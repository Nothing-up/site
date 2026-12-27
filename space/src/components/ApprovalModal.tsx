import { ShieldAlert } from 'lucide-react';

export interface ApprovalRequest {
  name: string;
  arguments: Record<string, unknown>;
  tier?: string;
  resolve: (approved: boolean) => void;
}

export function ApprovalModal({ request }: { request: ApprovalRequest }) {
  return (
    <div
      className="nk-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="nk-approval-title"
    >
      <div className="nk-modal">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <ShieldAlert size={20} color="#eab557" />
          <div>
            <div className="nk-kicker" style={{ marginBottom: 2 }}>
              Tool Approval Required
            </div>
            <h2 id="nk-approval-title" className="nk-h2" style={{ margin: 0 }}>
              Allow <span className="nk-mono">{request.name}</span>?
            </h2>
          </div>
        </div>

        <p style={{ margin: 0, fontSize: 13, color: '#cdc4b4' }}>
          This tool is not marked read-only by its MCP server (tier:{' '}
          <span className="nk-mono">{request.tier || 'acting'}</span>). Inspect the exact JSON
          arguments before allowing execution from your browser.
        </p>

        <pre className="nk-json-pre">{JSON.stringify(request.arguments ?? {}, null, 2)}</pre>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button
            type="button"
            className="nk-btn nk-btn-danger"
            onClick={() => request.resolve(false)}
          >
            Deny Tool Call
          </button>
          <button
            type="button"
            className="nk-btn nk-btn-primary"
            onClick={() => request.resolve(true)}
          >
            Approve &amp; Run
          </button>
        </div>
      </div>
    </div>
  );
}
