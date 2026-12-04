# Post-quantum standards baseline

Checked December 3, 2026. Use these records to start an audit. Recheck the specific record before relying on a current status, deadline, advisory range, or library recommendation. A finding about an algorithm, protocol, provider, or deployed system needs evidence at that same layer.

## Standards and deployment records

| Record | Verified status and audit action | Primary sources |
| --- | --- | --- |
| ML-KEM | Final NIST FIPS 203. Use it for key establishment through a supported envelope or protocol profile. Check the publication page's planning note and errata for the revision in use. | [FIPS 203](https://csrc.nist.gov/pubs/fips/203/final) · [SP 800-227](https://csrc.nist.gov/pubs/sp/800/227/final) |
| ML-DSA and SLH-DSA | Final NIST FIPS 204 and 205 specify digital signature schemes. Select a deployment profile supported by the signer, verifier, key infrastructure, and format. | [FIPS 204](https://csrc.nist.gov/pubs/fips/204/final) · [FIPS 205](https://csrc.nist.gov/pubs/fips/205/final) |
| NIST transition guidance | IR 8547 became final on October 27, 2026. Use its algorithm- and use-specific transition guidance with the policy applicable to the system. | [NIST IR 8547](https://csrc.nist.gov/pubs/ir/8547/final) |
| Hybrid TLS 1.3 | RFC 10024, published in August 2026, defines X25519MLKEM768, SecP256r1MLKEM768, and SecP384r1MLKEM1024. Confirm approval, configuration, peer support, and the negotiated group on each path. Verify certificate authentication separately. | [RFC 10024](https://www.rfc-editor.org/info/rfc10024/) · [IANA TLS parameters](https://www.iana.org/assignments/tls-parameters) |
| Library support | OpenSSL documents the hybrid groups for its 3.5 series. Check the exact installed provider, build, and affected version ranges. The upstream release timeline lists 3.5.10 on December 1, 2026. Treat local protocol-test output separately from vendor patch evidence. | [OpenSSL group configuration](https://docs.openssl.org/3.5/man3/SSL_CTX_set1_curves/) · [OpenSSL release and advisory timeline](https://www.openssl-library.org/news/timeline/) |
| Implementation advisory | OpenSSL lists CVE-2026-120666 as affecting the AES-SIV implementation in its 3.5 series before 3.5.10. Check actual AES-SIV use and downstream backports before assigning applicability. Keep this finding scoped to the cited implementation and versions. | [OpenSSL 3.5 vulnerability records](https://www.openssl-library.org/news/vulnerabilities-3.5/) |
| Compliance evidence | Check the vendor module certificate, operational environment, and approved services independently of the algorithm standard and the compatibility test. | [NIST CMVP validated modules](https://csrc.nist.gov/projects/cryptographic-module-validation-program/validated-modules/search) |

## Recent research and coordinated guidance

- **November 30, 2026, independent research assessment.** CIRG assessed the reported lattice research as a theoretical advance whose application to the deployed NIST ML-KEM and ML-DSA parameters still falls far beyond practical reach. Keep algorithm agility and validated settings in the plan. Watch for a change in applied estimates, standards, or advisories. [CIRG initial assessment](https://cirg.org/statements/1/)
- **December 2, 2026, industry statement.** Amazon, Anthropic, Apple, Cloudflare, Google, Microsoft, OpenAI, and Oracle backed accelerating adoption of NIST post-quantum standards. Treat the statement as a planning and coordination signal. Use standards publishers and vendor evidence for protocol, parameter, patch, and runtime decisions. [Joint statement published by Anthropic](https://www.anthropic.com/news/joint-statement-post-quantum-cryptography)
- **December 2, 2026, public-sector guidance.** The U.S. joint statement urged coordinated upgrades. The NSA advisory asks National Security Systems owners and vendors to accelerate their transition. The Australian Cyber Security Centre independently advised continuing migration and building the ability to change algorithms. Apply each source to its stated audience and the system's actual obligations. [U.S. joint statement](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662453/joint-statement-from-oncd-nsa-and-cisa-on-recent-advances-in-cryptographic-and/) · [NSA National Security Systems advisory](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/) · [ACSC guidance](https://www.cyber.gov.au/blog/ai-and-the-future-of-cryptography)

## Refresh this baseline

The `post-quantum-crypto-research` workflow can refresh this reference. Record the source's publication or revision date, exact scope and status, verification date, and the specific audit decision it changes. Preserve prior evidence when a source becomes inaccessible and mark which facts could not be freshly verified.
