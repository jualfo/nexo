"use client";

/**
 * Campos de formulario de Nexo sobre los controles de Arc.
 * Cada uno deja su valor en un <input type="hidden" name=…> con el formato que esperan las server actions:
 * montos en pesos (no centavos), fechas YYYY-MM-DD y horas HH:MM.
 */
import { useState } from "react";
import { MoneyInput } from "@/components/arc/money-input/money-input";
import { DatePicker } from "@/components/arc/date-picker/date-picker";
import { TimePicker } from "@/components/arc/time-picker/time-picker";
import { Select } from "@/components/arc/select/select";
import { Combobox } from "@/components/arc/combobox/combobox";
import { Switch } from "@/components/arc/switch/switch";
import { NumberField } from "@/components/arc/number-field/number-field";
import SegmentedControl from "@/components/arc/segmented-control/segmented-control";

const CURRENCY = process.env.NEXT_PUBLIC_CURRENCY || "DOP";

const toISO = (d?: Date) =>
  d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` : "";
const fromISO = (s?: string | null) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(`${s}T12:00:00`) : undefined);

type Opt = { value: string; label: string };

export function MoneyField({
  name,
  label,
  defaultValue = null,
  hideLabel,
  quickAdd = [500, 1000, 5000],
  description,
}: {
  name: string;
  label: string;
  defaultValue?: number | null;
  hideLabel?: boolean;
  quickAdd?: number[];
  description?: string;
}) {
  // MoneyInput trabaja en unidades menores (centavos); al servidor se envían pesos.
  const [minor, setMinor] = useState<number | null>(defaultValue == null ? null : Math.round(defaultValue * 100));
  const [major, setMajor] = useState<number | null>(defaultValue);
  return (
    <>
      <MoneyInput
        label={label}
        hideLabel={hideLabel}
        value={minor}
        onValueChange={(v, details) => {
          setMinor(v);
          setMajor(details.major);
        }}
        currency={CURRENCY}
        currencies={[CURRENCY]}
        locale="es-DO"
        quickAdd={quickAdd}
        description={description}
      />
      <input type="hidden" name={name} value={major ?? ""} />
    </>
  );
}

export function DateField({ name, label, defaultValue, description }: { name: string; label: string; defaultValue?: string | null; description?: string }) {
  const [value, setValue] = useState<Date | undefined>(fromISO(defaultValue));
  return (
    <>
      <DatePicker label={label} value={value} onChange={setValue} locale="es-DO" description={description} showToday />
      <input type="hidden" name={name} value={toISO(value)} />
    </>
  );
}

export function TimeField({ name, label, defaultValue = "09:00" }: { name: string; label: string; defaultValue?: string }) {
  const [value, setValue] = useState(defaultValue);
  return (
    <>
      <TimePicker label={label} value={value} onChange={setValue} format="24h" minuteStep={15} />
      <input type="hidden" name={name} value={value} />
    </>
  );
}

export function SelectField({
  name,
  label,
  options,
  defaultValue,
  placeholder,
  onValueChange,
}: {
  name: string;
  label: string;
  options: Opt[];
  defaultValue?: string;
  placeholder?: string;
  onValueChange?: (v: string) => void;
}) {
  const [value, setValue] = useState(defaultValue ?? "");
  return (
    <>
      <Select
        label={label}
        options={options}
        value={value || undefined}
        placeholder={placeholder}
        onValueChange={(v) => {
          setValue(v);
          onValueChange?.(v);
        }}
      />
      <input type="hidden" name={name} value={value} />
    </>
  );
}

export function ComboField({ name, label, options, defaultValue, placeholder }: { name: string; label: string; options: Opt[]; defaultValue?: string; placeholder?: string }) {
  const [value, setValue] = useState(defaultValue ?? "");
  return (
    <>
      <Combobox label={label} options={options} value={value} onValueChange={setValue} placeholder={placeholder ?? "Busca o elige…"} emptyMessage="Sin resultados" />
      <input type="hidden" name={name} value={value} />
    </>
  );
}

export function SwitchField({ name, label, defaultChecked = false, value = "1" }: { name: string; label: string; defaultChecked?: boolean; value?: string }) {
  const [on, setOn] = useState(defaultChecked);
  return (
    <>
      <Switch label={label} checked={on} onCheckedChange={setOn} />
      {on && <input type="hidden" name={name} value={value} />}
    </>
  );
}

export function NumberInputField({
  name,
  label,
  defaultValue = 0,
  min = 0,
  max,
  step = 1,
  suffix,
}: {
  name: string;
  label: string;
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
}) {
  const [value, setValue] = useState(defaultValue);
  return (
    <>
      <NumberField label={label} value={value} onValueChange={setValue} min={min} max={max} step={step} suffix={suffix} locale="es-DO" />
      <input type="hidden" name={name} value={value} />
    </>
  );
}

export function SegmentedField({
  name,
  label,
  options,
  value,
  onValueChange,
}: {
  name: string;
  label: string;
  options: Opt[];
  value: string;
  onValueChange: (v: string) => void;
}) {
  return (
    <>
      <SegmentedControl label={label} options={options} value={value} onValueChange={onValueChange} fullWidth />
      <input type="hidden" name={name} value={value} />
    </>
  );
}
