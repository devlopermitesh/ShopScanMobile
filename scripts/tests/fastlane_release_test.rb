require "minitest/autorun"
require_relative "../../android/fastlane/release_inputs"

class FastlaneReleaseTest < Minitest::Test
  def test_credentials_must_match_the_environment
    assert_equal "local", StoreScanRelease.credential_source("local", {})
    assert_equal "ci", StoreScanRelease.credential_source("ci", { "GITHUB_ACTIONS" => "true" })
    assert_raises(StoreScanRelease::ConfigurationError) do
      StoreScanRelease.credential_source("local", { "CI" => "true" })
    end
  end

  def test_missing_ci_credential_cannot_fall_back_to_local
    assert_raises(StoreScanRelease::ConfigurationError) do
      StoreScanRelease.with_credential("ci", {}) { flunk "Credential selection should fail" }
    end
  end

  def test_temporary_ci_credential_is_private_and_removed_after_error
    Dir.mktmpdir do |directory|
      env = {
        "RUNNER_TEMP" => directory,
        "GOOGLE_PLAY_SERVICE_ACCOUNT_JSON" => JSON.generate({
          "type" => "service_account",
          "client_email" => "fixture@example.test",
          "private_key" => "fixture"
        })
      }
      file = nil
      assert_raises(RuntimeError) do
        StoreScanRelease.with_credential("ci", env) do |path|
          file = path
          assert_equal 0o600, File.stat(path).mode & 0o777
          raise "fixture upload failure"
        end
      end
      refute File.exist?(file)
      refute env.key?("GOOGLE_PLAY_SERVICE_ACCOUNT_JSON")
    end
  end

  def test_bundle_path_is_limited_to_its_expected_artifact_directory
    Dir.mktmpdir do |directory|
      bundle = File.join(directory, "signed.aab")
      File.write(bundle, "test-only placeholder")
      env = { "RELEASE_ARTIFACT_DIR" => directory }
      assert_equal bundle, StoreScanRelease.bundle_path(bundle, "ci", env)

      File.symlink(bundle, File.join(directory, "linked.aab"))
      %W[#{directory}/linked.aab #{directory}/../signed.aab /outside/signed.aab].each do |invalid|
        assert_raises(StoreScanRelease::ConfigurationError) { StoreScanRelease.bundle_path(invalid, "ci", env) }
      end
    end
  end

  def test_release_status_is_limited_to_internal_draft_or_completed
    assert_equal "completed", StoreScanRelease.release_status(nil)
    assert_equal "draft", StoreScanRelease.release_status("draft")
    assert_raises(StoreScanRelease::ConfigurationError) { StoreScanRelease.release_status("production") }

    fastfile = File.read(File.join(StoreScanRelease::ANDROID_DIR, "fastlane", "Fastfile"))
    assert_match(/track: "internal"/, fastfile)
    refute_match(/track_promote_to:/, fastfile)
  end

  def test_disables_the_publishers_default_request_retries
    client = Class.new do
      def self.make_from_config(params: nil)
        request_options = Struct.new(:retries).new(params.fetch(:retries))
        Struct.new(:client).new(Struct.new(:request_options).new(request_options))
      end
    end
    client.singleton_class.prepend(StoreScanRelease::NoPublisherRetries)
    assert_equal 0, client.make_from_config(params: { retries: 5 }).client.request_options.retries
  end

  def test_release_notes_preserve_text_and_cleanup
    metadata = nil
    StoreScanRelease.with_release_notes("First line\r\n$(fixture) 'quoted'") do |directory|
      metadata = directory
      assert_equal "First line\n$(fixture) 'quoted'", File.read(File.join(directory, "en-US/changelogs/default.txt"))
    end
    refute File.exist?(metadata)
  end
end
