import java.io.OutputStream;
import java.nio.file.Path;
import java.security.CodeSigner;
import java.security.MessageDigest;
import java.security.cert.X509Certificate;
import java.util.HashSet;
import java.util.HexFormat;
import java.util.Locale;
import java.util.jar.JarFile;

class VerifyReleaseSignature {
    public static void main(String[] args) throws Exception {
        String expected = args[1].replace(":", "").toLowerCase(Locale.ROOT);
        MessageDigest sha256 = MessageDigest.getInstance("SHA-256");
        var names = new HashSet<String>();
        int signedEntries = 0;

        try (var bundle = new JarFile(Path.of(args[0]).toFile(), true)) {
            var entries = bundle.entries();
            while (entries.hasMoreElements()) {
                var entry = entries.nextElement();
                String name = entry.getName().toUpperCase(Locale.ROOT);
                if (!names.add(entry.getName())) {
                    throw new SecurityException("Bundle contains duplicate entries");
                }
                if (entry.isDirectory() || name.equals("META-INF/MANIFEST.MF")
                    || name.matches("META-INF/[^/]+\\.(SF|RSA|DSA|EC)")
                    || name.matches("META-INF/SIG-[^/]+")) {
                    continue;
                }

                try (var stream = bundle.getInputStream(entry)) {
                    stream.transferTo(OutputStream.nullOutputStream());
                }
                CodeSigner[] signers = entry.getCodeSigners();
                if (signers == null || signers.length != 1) {
                    throw new SecurityException("Bundle payload must have exactly one valid signer");
                }
                var signer = (X509Certificate) signers[0].getSignerCertPath().getCertificates().get(0);
                signer.checkValidity();
                if (!expected.equals(HexFormat.of().formatHex(sha256.digest(signer.getEncoded())))) {
                    throw new SecurityException("Bundle signer does not match the expected upload certificate");
                }
                signedEntries++;
            }
        }

        if (signedEntries == 0) {
            throw new SecurityException("Bundle has no signed payload");
        }
        System.out.println("Bundle signature and upload certificate verified.");
    }
}
