# Inventory and migration checks

Read this when auditing an application or planning changes. Start with the repository's own documentation and build information, then follow cryptography to its effective provider. A string match is a lead until its purpose and reachability are known.

## Discovery map

| Boundary | Where to look | What confirms it |
| --- | --- | --- |
| Network and trust | TLS, mTLS, SSH, VPN, service mesh, CDN, gateway, ingress, listener settings, certificate issuance and verification | Running versions, configuration, negotiated group and signature, termination boundary, certificate chain and peer support |
| Identity and integrity | JWT/JWS and SAML, package and update signing, Git signatures, firmware, secure boot, document signatures, trust roots, signing services | Actual sign and verify paths, accepted algorithms, key IDs, signer and verifier deployment constraints, artifact retention |
| Data protection | Envelope encryption, KMS/HSM calls, wrapping keys, backups, application AEAD, password storage, RNG | Data and key types, composition, rotation scope, nonce and randomness policy, decryption requirements, relevant module versions |
| Dependencies and build | Manifests, lockfiles, dependency graphs and SBOMs, vendored libraries, native bindings, feature flags, container images and OS providers | Resolved dependency, linked library, enabled provider, target platform, package backports and authoritative advisories |
| Storage and interop | Version fields, serialized public keys or ciphertexts, schema limits, queues, old clients and appliances | Protocol profile, actual byte sizes, format parsing, compatibility condition, recovery path |

Use repository searches for algorithm names and relevant APIs, then trace caller defaults and transitive use. Examples include `RSA`, `ECDH`, `X25519`, `ECDSA`, `Ed25519`, `DiffieHellman`, `SHA1`, `MD5`, `3DES`, `RC4`, `cipherSuites`, `namedGroups`, `sign`, `verify`, `wrapKey`, and `encapsulate`. Use language-native dependency tools or existing SBOMs for coverage. Prefer local metadata and avoid uploading repository output.

## Record a finding

| Field | Example |
| --- | --- |
| Asset and purpose | Gateway TLS key agreement for long-retention traffic |
| Evidence | Deployment config and staging handshake showing the classical group |
| Policy and risk | Quantum-sensitive key establishment, external facing, long confidentiality lifetime |
| Scope and confidence | Observed on staging, production and CDN termination require confirmation |
| Change and blockers | Send supported peers through a published hybrid group, validate the terminating library and legacy peer inventory |
| Verification | Preferred and required modes, valid authenticator, unsupported peers, bytes and latency at the same load |

Classify RSA, finite-field DH, and elliptic-curve public-key systems by actual use. Data a passive observer can capture has a confidentiality clock that differs from the trust lifetime of a signed artifact. A mathematically quantum-sensitive choice can still meet a current classical policy. For legacy cryptography, verify the exact context. SHA-1 in new signatures or MD5 in a security boundary has a different risk from a non-security identifier. Also look for independent issues such as unauthenticated encryption, invalid nonce handling, insufficient strength, unsupported providers, and advisory ranges. Follow the applicable NIST policy and deployment profile. [NIST transition guidance](https://csrc.nist.gov/pubs/ir/8547/final) · [NIST algorithm and key-length transitions](https://csrc.nist.gov/pubs/sp/800/131/a/r2/final)

## Match the change to the existing contract

- **TLS, SSH, VPN, or other network protocols.** Choose a published, policy-approved method supported by both peers. Validate the exact identifier, version and peer capabilities. Plan authentication separately from key agreement.
- **Signatures and trust.** Choose ML-DSA or SLH-DSA only through a compatible, verified signature profile and library. Plan signer, verifier, trust roots, size limits, renewal, and old artifacts together. Constrain any legacy verification to the defined compatibility window and policy.
- **Encrypted data.** Preserve appropriate authenticated symmetric encryption. Where public-key key establishment is needed, use a supported KEM-based envelope and its prescribed KDF and AEAD. Plan rewrapping or re-encryption, key IDs, readers, backups, and key access. The change protects the copies it reaches and future records.
- **Unsupported infrastructure.** Record the vendor, exact interfaces, and upgrade path. Prefer a supported replacement or clearly scoped mitigation that can be verified. A proposed binding or selection announcement belongs in the risk and research notes until it can be deployed under policy.

## Verify migration

Capture baseline and candidate versions, configs, and representative load. Verify successful modern negotiation, supported legacy compatibility where allowed, rejection when required protection is absent, malformed inputs, certificate and signature checks, old and new stored data, and staged rollback. Track observed groups and signatures as metadata without recording secrets. Compare handshake and signature sizes, end-to-end latency, CPU and memory, and client success rates. Test the product's actual provider and certificate path before approving rollout. Record any policy exception with scope, owner, review date, and the metric that will drive retirement.
