"""Offline pair review. Use evidence or rewrite for MiniLM, it-evidence or en-rewrite for specialist weights."""
import argparse
import hashlib
import json
import sys
from pathlib import Path

DIGESTS = {
    'it': {
        'config.json':'4e4430c95100d613df80fa01276f231931e1b535557cf62fbb3cc50323e50cca',
        'tokenizer.json':'3aca3ce69a0a35aeb144a52c4f1d41c4246b8785f8f398315cc8fb6b24057810',
        'model_quantized.onnx':'27c39e884c14b03cf46cfc5485971b6db70ff330220d93dfe729c63fde43af0e'},
    'en': {
        'config.json':'16086cec350a141de1d94662d9c35ede8c16a7b6777f75ed1325a91453701114',
        'tokenizer.json':'e9ddd853a4a31023721c993458663f2019e3154a05dacf0d2b3c217e53d9bdc8',
        'model.safetensors':'8d1d4f6bde4bfc2119aecb4ffb9c85aae991b6c3e3ece683b2c8d87848ceb0a5'}
}


def verify(folder,lang):
    for name,digest in DIGESTS[lang].items():
        with (folder/name).open('rb') as stream:
            if hashlib.file_digest(stream,'sha256').hexdigest()!=digest:
                raise ValueError(f'Unexpected model asset: {name}')


def infer(lang,pairs,models,progress=False):
    if lang not in DIGESTS or not pairs or not all(isinstance(s,str) and s.strip() for a,b in pairs for s in (a,b)):
        raise ValueError('Provide nonempty sentence pairs and a supported task.')
    folder=models/lang
    verify(folder,lang)
    from tokenizers import Tokenizer
    import numpy as np
    tokenizer=Tokenizer.from_file(str(folder/'tokenizer.json'))
    tokenizer.no_truncation()
    tokenizer.no_padding()
    if lang=='it':
        import onnxruntime as ort
        ort.disable_telemetry_events()
        opts=ort.SessionOptions()
        opts.intra_op_num_threads=3
        session=ort.InferenceSession(str(folder/'model_quantized.onnx'),sess_options=opts,providers=['CPUExecutionProvider'])
        def predict(data):
            return session.run(None,{k.name:data[k.name] for k in session.get_inputs()})[0]
    else:
        import torch
        from transformers import DebertaV2Config,DebertaV2ForSequenceClassification
        from safetensors.torch import load_file
        torch.set_num_threads(4)
        config=DebertaV2Config.from_json_file(str(folder/'config.json'))
        model=DebertaV2ForSequenceClassification(config)
        model.load_state_dict(load_file(str(folder/'model.safetensors')),strict=True)
        model.eval()
        def predict(data):
            with torch.inference_mode():
                return model(input_ids=torch.from_numpy(data['input_ids']),
                             attention_mask=torch.from_numpy(data['attention_mask'])).logits.numpy()
    output=[None]*len(pairs)
    pending=[]
    for i,(a,b) in enumerate(pairs):
        row=tokenizer.encode(a,b)
        if len(row.ids)>512:
            output[i]=dict(record=i+1,label='too_long',flag=True,manual_review_required=True)
        else:
            pending.append((len(row.ids),i,row))
    pending.sort()
    size=12
    for start in range(0,len(pending),size):
        batch=pending[start:start+size]
        width=batch[-1][0]
        data={name:np.zeros((len(batch),width),dtype=np.int64) for name in ['input_ids','attention_mask','token_type_ids']}
        for j,(n,i,row) in enumerate(batch):
            data['input_ids'][j,:n]=row.ids
            data['attention_mask'][j,:n]=1
            data['token_type_ids'][j,:n]=row.type_ids
        logits=predict(data)
        if not np.isfinite(logits).all():raise ValueError('nonfinite logits')
        values=np.exp(logits-logits.max(axis=1,keepdims=True))
        scores=values/values.sum(axis=1,keepdims=True)
        for (_,i,_),p in zip(batch,scores):
            support=float(p[0 if lang=='it' else 1])
            threshold=0.98 if lang=='it' else 0.71
            flag=support<threshold
            output[i]=dict(record=i+1,label='review' if flag else 'compatible',
                           threshold=threshold,support=support,flag=flag,manual_review_required=True)
        if progress and start%480==0:print(start,len(pending),file=sys.stderr,flush=True)
    if any(r is None for r in output):raise ValueError('Incomplete inference')
    return output


def scorer(folder):
    import numpy as np
    import onnxruntime as ort
    from tokenizers import Tokenizer
    ort.disable_telemetry_events()
    for name,digest in [('model_quantized.onnx','55614f3c7da74184742eaa0006b978744437aa91de9ba4913db42f94d7844a8f'),
                        ('tokenizer.json','d0091a328b3441d754e481db5a390d7f3b8dabc6016869fd13ba350d23ddc4cd')]:
        with (folder/name).open('rb') as f:
            if hashlib.file_digest(f,'sha256').hexdigest()!=digest:
                raise ValueError(f'Unexpected model asset: {name}')
    tokenizer=Tokenizer.from_file(str(folder/'tokenizer.json'))
    tokenizer.no_truncation()
    tokenizer.no_padding()
    opts=ort.SessionOptions()
    opts.intra_op_num_threads=2
    session=ort.InferenceSession(str(folder/'model_quantized.onnx'),sess_options=opts,providers=['CPUExecutionProvider'])
    def score(premise,hypothesis):
        if not all(isinstance(s,str) and s.strip() for s in (premise,hypothesis)):
            raise ValueError('Two non-empty strings required')
        encoded=tokenizer.encode(premise,hypothesis)
        if len(encoded.ids)>512:
            return dict(label='too_long',tokens=len(encoded.ids))
        inputs={'input_ids':encoded.ids,'attention_mask':encoded.attention_mask,'token_type_ids':encoded.type_ids}
        logits=session.run(None,{x.name:np.array([inputs[x.name]],dtype=np.int64) for x in session.get_inputs()})[0][0]
        if not np.isfinite(logits).all():raise ValueError('Nonfinite output')
        probs=np.exp(logits-logits.max())
        values=probs/probs.sum()
        labels=['entailment','neutral','contradiction']
        return dict(label=labels[int(np.argmax(values))],scores={key:round(float(v),4) for key,v in zip(labels,values)})
    return score


def review(rows,score,mode):
    if not isinstance(rows,list) or not rows:
        raise ValueError('Expected non-empty JSON list')
    results=[]
    for i,r in enumerate(rows,1):
        if mode=='rewrite':
            a,b=r['before'],r['after']
            checks=[score(a,b),score(b,a)]
        else:
            checks=[score(r['excerpt'],r['claim'])]
        results.append(dict(record=i,key=r.get('key'),directions=checks,
                            flag=any(c['label']!='entailment' for c in checks),manual_review_required=True))
    return results



def main(specialist_only=False):
    cli = argparse.ArgumentParser(description=__doc__)
    modes = ['it-evidence', 'en-rewrite']
    if not specialist_only:
        modes.extend(['evidence', 'rewrite'])
    cli.add_argument('mode', choices=modes)
    cli.add_argument('pairs', type=Path)
    cli.add_argument('models', type=Path)
    args = cli.parse_args()
    try:
        rows = json.loads(args.pairs.read_text(encoding='utf-8'))
        fields = ('excerpt', 'claim') if args.mode.endswith('evidence') else ('before', 'after')
        if not isinstance(rows, list) or not rows or not all(
            isinstance(row, dict) and all(isinstance(row.get(f), str) and row[f].strip() for f in fields)
            for row in rows
        ):
            raise ValueError(f'Provide a nonempty JSON list of objects with {fields[0]} and {fields[1]} strings')
        if args.mode in ('evidence', 'rewrite'):
            result = review(rows, scorer(args.models), args.mode)
        else:
            result = infer(args.mode[:2], [(r[fields[0]], r[fields[1]]) for r in rows], args.models)
    except (OSError, ValueError, TypeError, KeyError, ImportError, RuntimeError) as exc:
        cli.error(str(exc))
    print(json.dumps(result, indent=2))
    return int(any(row['flag'] for row in result))


if __name__ == '__main__':
    raise SystemExit(main())
