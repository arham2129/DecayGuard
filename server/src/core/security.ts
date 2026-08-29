import { URL } from 'url';

/**
 * SSRF and Input Sanitization Guard for DecayGuard.
 * Validates repository URLs and blocks loopback, link-local, private, and cloud metadata addresses.
 */
export class SecurityGuard {
  private static readonly BLOCKED_IP_PREFIXES = [
    '0.',          // Current network
    '10.',         // Private network RFC 1918
    '127.',        // Loopback RFC 1122
    '169.254.',    // Link-local RFC 3927 / AWS Metadata (169.254.169.254)
    '172.16.', '172.17.', '172.18.', '172.19.', '172.20.', '172.21.', '172.22.',
    '172.23.', '172.24.', '172.25.', '172.26.', '172.27.', '172.28.', '172.29.',
    '172.30.', '172.31.', // Private network RFC 1918
    '192.168.',    // Private network RFC 1918
    '::1',         // IPv6 Loopback
    'fc00:',       // IPv6 Unique local
    'fe80:',       // IPv6 Link-local
  ];

  private static readonly GITHUB_URL_REGEX = /^https:\/\/github\.com\/([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)(?:\/)?$/;

  /**
   * Validates a GitHub repository URL and extracts owner and repository name.
   */
  public static validateGitHubUrl(rawUrl: string): { isValid: boolean; owner?: string; repo?: string; error?: string } {
    if (!rawUrl || typeof rawUrl !== 'string') {
      return { isValid: false, error: 'GitHub URL is required and must be a string' };
    }

    const trimmed = rawUrl.trim();
    const match = trimmed.match(this.GITHUB_URL_REGEX);
    if (!match) {
      return {
        isValid: false,
        error: 'Invalid GitHub URL format. Expected: https://github.com/owner/repository',
      };
    }

    const owner = match[1];
    let repo = match[2];
    if (repo.endsWith('.git')) {
      repo = repo.slice(0, -4);
    }

    return { isValid: true, owner, repo };
  }

  /**
   * Validates an outbound URL to prevent SSRF attacks against internal network endpoints.
   */
  public static isSafeOutboundUrl(targetUrl: string): boolean {
    try {
      const parsed = new URL(targetUrl);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        return false;
      }

      const hostname = parsed.hostname.toLowerCase();

      // Only allow legitimate repository and registry hosts
      const ALLOWED_HOSTS = ['github.com', 'raw.githubusercontent.com', 'pypi.org', 'pypi.python.org'];
      if (!ALLOWED_HOSTS.some(allowed => hostname === allowed || hostname.endsWith('.' + allowed))) {
        return false;
      }

      // Check IP blacklists
      for (const prefix of this.BLOCKED_IP_PREFIXES) {
        if (hostname.startsWith(prefix) || hostname === 'localhost') {
          return false;
        }
      }

      return true;
    } catch {
      return false;
    }
  }

  /**
   * Sanitizes manifest text payloads, capping line count and size.
   */
  public static sanitizeManifestContent(content: string, maxBytes = 1048576, maxLines = 2000): { isSafe: boolean; sanitized?: string; error?: string } {
    if (typeof content !== 'string') {
      return { isSafe: false, error: 'Manifest content must be a string' };
    }

    if (Buffer.byteLength(content, 'utf8') > maxBytes) {
      return { isSafe: false, error: `Manifest file exceeds maximum allowed size of ${maxBytes / 1024 / 1024}MB` };
    }

    const lines = content.split('\n');
    if (lines.length > maxLines) {
      return { isSafe: false, error: `Manifest exceeds maximum of ${maxLines} lines` };
    }

    return { isSafe: true, sanitized: content };
  }
}
