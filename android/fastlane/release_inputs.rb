require "json"
require "tempfile"
require "tmpdir"
require "fileutils"

module StoreScanRelease
  class ConfigurationError < StandardError; end

  ANDROID_DIR = File.expand_path("..", __dir__).freeze
  LOCAL_CREDENTIAL = File.join(ANDROID_DIR, "playstorecredential.json").freeze

  module NoPublisherRetries
    def make_from_config(params: nil)
      super.tap { |publisher| publisher.client.request_options.retries = 0 }
    end
  end

  def self.credential_source(value, env = ENV)
    expected = env["GITHUB_ACTIONS"] == "true" || env["CI"] == "true" ? "ci" : "local"
    return value if value == expected

    raise ConfigurationError, "Select credentials:#{expected} for this environment."
  end

  def self.bundle_path(value, source, env = ENV)
    unless value.is_a?(String) && !value.empty? && !value.split("/").include?("..")
      raise ConfigurationError, "Supply the path to an existing signed AAB."
    end

    root = source == "ci" ? env["RELEASE_ARTIFACT_DIR"] : ANDROID_DIR
    raise ConfigurationError, "The verified artifact directory is missing." if root.to_s.empty?

    root = File.realpath(root)
    path = File.expand_path(value, ANDROID_DIR)
    unless path.start_with?("#{root}/") && File.extname(path) == ".aab" &&
           File.file?(path) && File.readable?(path) && !File.zero?(path) && File.realpath(path) == path
      raise ConfigurationError, "The AAB must be a nonempty regular file inside the approved artifact directory."
    end

    path
  rescue SystemCallError, ArgumentError
    raise ConfigurationError, "The signed AAB path could not be verified."
  end

  def self.with_credential(source, env = ENV)
    if source == "local"
      unless File.file?(LOCAL_CREDENTIAL) && File.readable?(LOCAL_CREDENTIAL) && !File.symlink?(LOCAL_CREDENTIAL)
        raise ConfigurationError, "The local Play service account file is missing or unreadable."
      end

      return yield LOCAL_CREDENTIAL
    end

    value = env.delete("GOOGLE_PLAY_SERVICE_ACCOUNT_JSON")
    begin
      data = JSON.parse(value.to_s)
    rescue JSON::ParserError
      raise ConfigurationError, "Configure GOOGLE_PLAY_SERVICE_ACCOUNT_JSON in google-play-internal."
    end
    unless data.is_a?(Hash) && data["type"] == "service_account" &&
           %w[client_email private_key].all? { |field| data[field].is_a?(String) && !data[field].empty? }
      raise ConfigurationError, "The deployment secret must contain a service account JSON key."
    end

    Tempfile.create(["storescan-play-", ".json"], env["RUNNER_TEMP"]) do |file|
      file.chmod(0o600)
      file.write(value)
      path = file.path
      file.close
      yield path
    end
  end

  def self.release_status(value)
    status = value.to_s.empty? ? "completed" : value
    return status if %w[completed draft].include?(status)

    raise ConfigurationError, "Internal release status must be completed or draft."
  end

  def self.with_release_notes(text, temporary_root = nil)
    return yield nil if text.to_s.empty?

    notes = text.encode(Encoding::UTF_8).gsub(/\r\n?/, "\n")
    if notes.length > 500
      raise ConfigurationError, "Release notes must be at most 500 characters."
    end
    Dir.mktmpdir("storescan-notes-", temporary_root) do |directory|
      path = File.join(directory, "en-US", "changelogs")
      FileUtils.mkdir_p(path)
      File.write(File.join(path, "default.txt"), notes, encoding: Encoding::UTF_8)
      yield directory
    end
  rescue EncodingError
    raise ConfigurationError, "Release notes must be valid UTF-8."
  end
end
