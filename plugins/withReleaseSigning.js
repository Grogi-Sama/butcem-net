// Signs Android release builds with the upload key.
// The key lives outside the repo; pass its properties file at build time:
//   ./gradlew bundleRelease -PbutcemnetUploadProperties=D:/path/to/butcemnet-upload.properties
// (or set the BUTCEMNET_UPLOAD_PROPERTIES environment variable).
// The properties file holds storeFile, storePassword, keyAlias and keyPassword.
const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER = '// butcemnet-release-signing';

const releaseSigningConfig = `
        ${MARKER}
        release {
            def uploadPropsPath = findProperty('butcemnetUploadProperties') ?: System.getenv('BUTCEMNET_UPLOAD_PROPERTIES')
            if (uploadPropsPath) {
                def uploadProps = new Properties()
                file(uploadPropsPath).withInputStream { uploadProps.load(it) }
                storeFile file(uploadProps['storeFile'])
                storePassword uploadProps['storePassword']
                keyAlias uploadProps['keyAlias']
                keyPassword uploadProps['keyPassword']
            }
        }`;

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (config) => {
    let gradle = config.modResults.contents;
    if (gradle.includes(MARKER)) return config;

    gradle = gradle.replace(/(signingConfigs \{\n\s*debug \{[^}]*\})/, `$1${releaseSigningConfig}`);
    gradle = gradle.replace(
      /(release \{\n(?:\s*\/\/.*\n)*\s*)signingConfig signingConfigs\.debug/,
      `$1signingConfig(findProperty('butcemnetUploadProperties') || System.getenv('BUTCEMNET_UPLOAD_PROPERTIES') ? signingConfigs.release : signingConfigs.debug)`
    );

    if (!gradle.includes(MARKER) || !gradle.includes('signingConfigs.release')) {
      throw new Error('withReleaseSigning: android/app/build.gradle did not match the expected template.');
    }
    config.modResults.contents = gradle;
    return config;
  });
};
