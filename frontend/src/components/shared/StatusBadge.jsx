export default function StatusBadge({ status }) {
  const style = status?.toLowerCase().replaceAll(' ', '-') ?? 'pending'
  return <span className={`status-badge status-${style}`}><i />{status}</span>
}
