const formats = [
  ["engineering-file", "OpenAPI"],
  ["terraform-file", "Terraform JSON"],
  ["schema-file", "JSON Schema"],
] as const;

export type EngineeringFormat = typeof formats[number][0];

export default function EngineeringFormats({ current, disabled, onFormat }: {
  current: EngineeringFormat;
  disabled: boolean;
  onFormat: (format: EngineeringFormat) => void;
}) {
  return (
    <nav className="engineering-formats" aria-label="Engineering file type">
      {formats.map(([format, label]) => current === format
        ? <span key={format} aria-current="page">{label}</span>
        : <button type="button" key={format} disabled={disabled}
            aria-label={`Import ${label}`} onClick={() => onFormat(format)}>{label}</button>
      )}
    </nav>
  );
}
