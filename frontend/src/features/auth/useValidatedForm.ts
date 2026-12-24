import { useState } from 'react';
import { type ZodType } from 'zod';

export function useValidatedForm<T extends Record<string, string>>(schema: ZodType<T>, initial: T) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({});
  function field<K extends keyof T>(key: K) {
    return {
      name: String(key), value: values[key],
      error: errors[key],
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
        setValues(current => ({ ...current, [key]: event.target.value }));
        setErrors(current => ({ ...current, [key]: undefined }));
      },
    };
  }
  function validate(): T | null {
    const result = schema.safeParse(values);
    if (result.success) { setErrors({}); return result.data; }
    const next: Partial<Record<keyof T, string>> = {};
    for (const issue of result.error.issues) {
      const key = issue.path[0] as keyof T;
      if (key in values && !next[key]) next[key] = issue.message;
    }
    setErrors(next);
    return null;
  }
  const reset = () => { setValues(initial); setErrors({}); };
  return { field, validate, reset };
}
