# Refresh a stale baseline

This example was checked December 3, 2026. Rerun the searches for a current refresh. Use the starting text below as a scratch input.

```markdown
- NIST IR 8547 is still draft guidance.
- X25519MLKEM768 is only an experimental TLS group.
- The new industry statement means current post-quantum standards should be replaced.
```

## Verify each claim

1. Search the official NIST publication by document identifier and open its publication history. The final NIST IR 8547 was published on October 27, 2026. Use the final guidance and verify the deadline or policy scope directly for the asset under review. [NIST IR 8547](https://csrc.nist.gov/pubs/ir/8547/final)
2. Search RFC Editor and the registry by exact group name. RFC 10024 was published in August 2026 and defines X25519MLKEM768 in TLS 1.3. The standards update changes the binding's status. Vendor versions and actual negotiation still need their own evidence. [RFC 10024](https://www.rfc-editor.org/info/rfc10024/) · [IANA TLS parameters](https://www.iana.org/assignments/tls-parameters)
3. Open the cited industry statement directly. On December 2, Amazon, Anthropic, Apple, Cloudflare, Google, Microsoft, OpenAI, and Oracle advocated accelerating adoption of the NIST standards. Compare with the independent assessment of the lattice research and agency guidance. CIRG classified the reported advance as theoretical for the specified NIST parameters and recommended continuing migration. The NSA directive has a National Security Systems scope. [Joint statement](https://www.anthropic.com/news/joint-statement-post-quantum-cryptography) · [CIRG assessment](https://cirg.org/statements/1/) · [NSA advisory](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/)
4. Check a real vendor and advisory as an independent layer. The OpenSSL 3.5 release timeline shows 3.5.10 on December 1. Its AES-SIV advisory applies to affected builds and usage of that component. Verify the deployed package and its backports. [OpenSSL release timeline](https://www.openssl-library.org/news/timeline/) · [OpenSSL 3.5 vulnerability records](https://www.openssl-library.org/news/vulnerabilities-3.5/)

## Expected update

```markdown
- NIST IR 8547 is final. Check its transition guidance for the specific use.
- RFC 10024 defines X25519MLKEM768 for TLS 1.3. Check the provider and verify negotiation.
- Continue adopting NIST PQC with cryptographic agility. Track independent assessment updates.
```

Attach the exact primary sources and checked dates to the new entries. Keep the current implementation recommendations within supported protocol and deployment profiles. Put the independent research assessment in the watch notes and the vendor advisory in implementation checks. The example compares what sources support, without probing external systems or reproducing research attacks.
