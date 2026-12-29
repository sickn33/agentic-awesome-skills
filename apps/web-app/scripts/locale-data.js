import pt from '../src/i18n/pt-BR.json' with { type: 'json' };
import de from '../src/i18n/de.json' with { type: 'json' };
import id from '../src/i18n/id.json' with { type: 'json' };
import es from '../src/i18n/es.json' with { type: 'json' };
import zh from '../src/i18n/zh-CN.json' with { type: 'json' };

import { dictionaries } from '../src/i18n/locales.js';

Object.assign(dictionaries, { 'pt-BR': pt, de, id, es, 'zh-CN': zh });
