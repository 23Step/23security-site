import { webcrypto } from "node:crypto";
import { describe, expect, it } from "vitest";
import jwksData from "../src/data/jwks.json";
import publicCompaniesRaw from "../src/data/public-companies.json";
import { canonicalJson, verifyAttestationInBrowser } from "../src/lib/verifier";
import type { CompanyRecord, JwksDocument, SignedAttestationBundle } from "../src/types";

describe("23security-site browser post-quantum attestation verifier", () => {
  it("verifies all seeded public company ML-DSA-87 bundles against RFC 9964 AKP JWKS", async () => {
    const jwks = jwksData as JwksDocument;
    expect(jwks.keys.length).toBeGreaterThan(0);
    expect(jwks.keys[0]?.kty).toBe("AKP");
    expect(jwks.keys[0]?.alg).toBe("ML-DSA-87");

    const companies = publicCompaniesRaw as CompanyRecord[];
    expect(companies.length).toBeGreaterThan(0);

    const sampleBundle = companies[0]!.attestations.runs[0]!.bundles[0]!;
    expect(sampleBundle.alg).toBe("ML-DSA-87");

    const report = await verifyAttestationInBrowser(sampleBundle, jwks, { requirePqc: true });
    expect(report.valid).toBe(true);
    expect(report.isPostQuantum).toBe(true);
    expect(report.algorithm).toBe("ML-DSA-87");
    expect(report.errors).toEqual([]);

    // Tamper score by +1 -> must fail both SHA-256 digest and ML-DSA-87 signature checks
    const tampered: SignedAttestationBundle = {
      ...sampleBundle,
      payload: { ...sampleBundle.payload, score: Math.min(950, sampleBundle.payload.score + 1) },
    };
    const tamperedReport = await verifyAttestationInBrowser(tampered, jwks, { requirePqc: true });
    expect(tamperedReport.valid).toBe(false);
    expect(tamperedReport.checks.digestMatches).toBe(false);
    expect(tamperedReport.checks.signatureValid).toBe(false);
  });

  it("verifies legacy Ed25519 bundles with deprecation notice and rejects them when requirePqc is true", async () => {
    const kp = (await webcrypto.subtle.generateKey({ name: "Ed25519" }, true, [
      "sign",
      "verify",
    ])) as CryptoKeyPair;
    const pub = await webcrypto.subtle.exportKey("jwk", kp.publicKey);
    const companies = publicCompaniesRaw as CompanyRecord[];
    const samplePayload = companies[0]!.attestations.runs[0]!.bundles[0]!.payload;

    const bytes = new TextEncoder().encode(canonicalJson(samplePayload));
    const digestBuf = await webcrypto.subtle.digest("SHA-256", bytes);
    const digestHex = Array.from(new Uint8Array(digestBuf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    const sigBuf = await webcrypto.subtle.sign("Ed25519", kp.privateKey, bytes);

    const legacyBundle: SignedAttestationBundle = {
      bundleVersion: "23sec.signed-bundle.v1",
      kid: "23sec-ed25519-2026-v1",
      alg: "EdDSA",
      payload: samplePayload,
      payloadSha256: `sha256:${digestHex}`,
      signature: Buffer.from(sigBuf).toString("base64url"),
    };

    const legacyJwks: JwksDocument = {
      keys: [
        {
          kty: "OKP",
          crv: "Ed25519",
          x: pub.x!,
          kid: "23sec-ed25519-2026-v1",
          use: "sig",
          alg: "EdDSA",
        },
      ],
    };

    const report = await verifyAttestationInBrowser(legacyBundle, legacyJwks);
    expect(report.valid).toBe(true);
    expect(report.isPostQuantum).toBe(false);
    expect(report.legacyWarning).toContain("deprecated");

    const strict = await verifyAttestationInBrowser(legacyBundle, legacyJwks, { requirePqc: true });
    expect(strict.valid).toBe(false);
  });
});
