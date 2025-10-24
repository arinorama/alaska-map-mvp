// SelectField Molecule - Select dropdown with MenuItem handling

import MenuItem from '@mui/material/MenuItem'
import TextField, { TextFieldProps } from '@mui/material/TextField'

export interface SelectOption {
  value: string
  label: string
}

interface SelectFieldProps extends Omit<TextFieldProps, 'select' | 'children' | 'onChange'> {
  label: string
  value: string
  onChange: (value: string) => void
  options: SelectOption[] | string[]
  required?: boolean
  error?: boolean
  helperText?: string
  placeholder?: string
}

// SelectField Component
export const SelectField = ({
  label,
  value,
  onChange,
  options,
  required = false,
  error = false,
  helperText,
  placeholder,
  fullWidth = true,
  ...props
}: SelectFieldProps) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value)
  }

  // Normalize options to SelectOption format
  const normalizedOptions: SelectOption[] = options.map((opt) =>
    typeof opt === 'string' ? { value: opt, label: opt } : opt
  )

  return (
    <TextField
      select
      label={label}
      value={value}
      onChange={handleChange}
      required={required}
      error={error}
      helperText={helperText}
      fullWidth={fullWidth}
      {...props}
    >
      {placeholder && (
        <MenuItem value="">
          <em>{placeholder}</em>
        </MenuItem>
      )}
      {normalizedOptions.map((option) => (
        <MenuItem key={option.value} value={option.value}>
          {option.label}
        </MenuItem>
      ))}
    </TextField>
  )
}
