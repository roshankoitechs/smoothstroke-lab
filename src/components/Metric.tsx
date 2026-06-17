type MetricProps = {
  label: string
  value: string
}

export const Metric = ({ label, value }: MetricProps) => (
  <div className="metric">
    <span>{label}</span>
    <strong>{value}</strong>
  </div>
)

