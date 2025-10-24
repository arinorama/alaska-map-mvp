// FormField Molecule - TextField wrapper with common patterns

import TextField, { TextFieldProps } from '@mui/material/TextField'

export type FormFieldType = 'text' | 'number' | 'email' | 'password'

interface FormFieldProps extends Omit<TextFieldProps, 'type' | 'onChange'> {
  label: string
  value: string | number
  onChange: (value: string) => void
  type?: FormFieldType
  required?: boolean
  error?: boolean
  helperText?: string
  placeholder?: string
  multiline?: boolean
  rows?: number
  step?: number
}

// FormField Component
export const FormField = ({
  label,
  value,
  onChange,
  type = 'text',
  required = false,
  error = false,
  helperText,
  placeholder,
  multiline = false,
  rows,
  step,
  fullWidth = true,
  ...props
}: FormFieldProps) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value)
  }

  return (
    <TextField
      label={label}
      value={value}
      onChange={handleChange}
      type={type}
      required={required}
      error={error}
      helperText={helperText}
      placeholder={placeholder}
      multiline={multiline}
      rows={rows}
      fullWidth={fullWidth}
      slotProps={{
        htmlInput: {
          ...(type === 'number' && step ? { step } : {}),
        },
      }}
      {...props}
    />
  )
}
