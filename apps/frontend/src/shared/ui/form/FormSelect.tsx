import {
  type ComponentPropsWithoutRef,
  type ReactNode,
  useId,
} from 'react';
import {
  useController,
  useFormContext,
  type FieldPathByValue,
  type FieldValues,
} from 'react-hook-form';
import { ChevronDown } from 'lucide-react';

import { getFieldErrorId } from './fieldIds';
import { FormField, type FormErrorFormatter } from './FormField';

type SelectValue = ComponentPropsWithoutRef<'select'>['value'];

type FormSelectOption = {
  disabled?: boolean;
  label: string;
  value: string;
};

type FormSelectProps<
  TFieldValues extends FieldValues,
  TName extends FieldPathByValue<TFieldValues, SelectValue> = FieldPathByValue<
    TFieldValues,
    SelectValue
  >,
> = Omit<
  ComponentPropsWithoutRef<'select'>,
  'defaultValue' | 'name' | 'value'
> & {
  formatError?: FormErrorFormatter;
  frameClassName?: string;
  icon?: ReactNode;
  label: string;
  name: TName;
  options: readonly FormSelectOption[];
  showChevron?: boolean;
};

export function FormSelect<
  TFieldValues extends FieldValues,
  TName extends FieldPathByValue<TFieldValues, SelectValue> = FieldPathByValue<
    TFieldValues,
    SelectValue
  >,
>({
  formatError,
  frameClassName,
  icon,
  label,
  name,
  options,
  showChevron = false,
  onBlur,
  onChange,
  className,
  'aria-describedby': ariaDescribedBy,
  ...selectProps
}: FormSelectProps<TFieldValues, TName>) {
  const generatedId = useId();
  const id = `form-select-${String(name).replaceAll('.', '-')}-${generatedId}`;
  const { control } = useFormContext<TFieldValues>();
  const { field, fieldState } = useController({ control, name });
  const error = fieldState.error?.message;
  const describedBy = [ariaDescribedBy, error ? getFieldErrorId(id) : undefined]
    .filter(Boolean)
    .join(' ');
  const selectClassName = [
    `min-h-10 w-full cursor-pointer appearance-none border-0 bg-transparent py-0 ${showChevron ? 'pe-9' : 'pe-3'} text-foreground outline-none disabled:cursor-not-allowed disabled:text-muted-foreground`,
    icon ? 'ps-9' : 'ps-3.5',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <FormField
      error={error}
      frameClassName={frameClassName}
      formatError={formatError}
      htmlFor={id}
      icon={icon}
      label={label}
    >
      <select
        {...selectProps}
        aria-describedby={describedBy || undefined}
        className={selectClassName}
        id={id}
        name={field.name}
        onBlur={(event) => {
          field.onBlur();
          onBlur?.(event);
        }}
        onChange={(event) => {
          field.onChange(event);
          onChange?.(event);
        }}
        ref={field.ref}
        value={(field.value ?? '') as SelectValue}
      >
        {options.map((option) => (
          <option disabled={option.disabled} key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {showChevron ? <ChevronDown aria-hidden="true" className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={15} /> : null}
    </FormField>
  );
}
