'use client';

import React, { useId, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Image as ImageIcon, Plus, Trash2 } from 'lucide-react';
import type { ModuleDefinition, ModuleFieldSchema } from '@/modules/types';
import { resolveBlockProps } from '@/modules/registry';
import { MediaPickerModal } from '@/components/admin/MediaPickerModal';

export interface SchemaInspectorProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  moduleDef: ModuleDefinition<any>;
  value: Record<string, unknown>;
  onChange: (nextProps: Record<string, unknown>) => void;
}

function buildEmptyListItem(itemFields: ModuleFieldSchema[] = []): Record<string, unknown> {
  const item: Record<string, unknown> = {};
  for (const field of itemFields) {
    if (field.type === 'boolean') item[field.key] = false;
    else if (field.type === 'list' || field.type === 'gallery') item[field.key] = [];
    else if (field.type === 'select') item[field.key] = field.options?.[0]?.value ?? '';
    else if (field.type === 'color') item[field.key] = '#171614';
    else item[field.key] = '';
  }
  return item;
}

function FieldControl({
  field,
  val,
  onFieldChange,
}: {
  field: ModuleFieldSchema;
  val: unknown;
  onFieldChange: (nextVal: unknown) => void;
}) {
  const inputId = useId();
  const [pickerOpen, setPickerOpen] = useState(false);

  const inputStyle: React.CSSProperties = {
    backgroundColor: 'var(--wh-surface-raised)',
    border: '1px solid var(--wh-border)',
    borderRadius: 'var(--wh-radius-control)',
    color: 'var(--wh-text-primary)',
  };

  if (field.type === 'list' || field.type === 'gallery') {
    const items = Array.isArray(val) ? (val as Record<string, unknown>[]) : [];
    const subFields = field.itemFields ?? [];

    function updateItem(idx: number, nextItem: Record<string, unknown>) {
      onFieldChange(items.map((it, i) => (i === idx ? nextItem : it)));
    }

    function moveItem(idx: number, dir: -1 | 1) {
      const target = idx + dir;
      if (target < 0 || target >= items.length) return;
      const copy = [...items];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      onFieldChange(copy);
    }

    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium" style={{ color: 'var(--wh-text-secondary)' }}>
            {field.label} ({items.length})
          </span>
          <button
            type="button"
            onClick={() => onFieldChange([...items, buildEmptyListItem(subFields)])}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium"
            style={{
              backgroundColor: 'var(--wh-surface-raised)',
              border: '1px solid var(--wh-border)',
              borderRadius: 'var(--wh-radius-control)',
              color: 'var(--wh-text-primary)',
            }}
          >
            <Plus size={14} strokeWidth={1.5} />
            <span>Añadir elemento</span>
          </button>
        </div>

        <div className="space-y-3">
          {items.map((item, idx) => (
            <div
              key={idx}
              className="space-y-2.5 p-3"
              style={{
                backgroundColor: 'var(--wh-surface)',
                border: '1px solid var(--wh-border)',
                borderRadius: 'var(--wh-radius-card)',
              }}
            >
              <div className="flex items-center justify-between">
                <span
                  className="wh-tabular text-xs"
                  style={{ fontFamily: 'var(--wh-font-mono)', color: 'var(--wh-text-muted)' }}
                >
                  Elemento {idx + 1}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveItem(idx, -1)}
                    disabled={idx === 0}
                    aria-label={`Subir elemento ${idx + 1}`}
                    className="p-1 disabled:opacity-40"
                    style={{ color: 'var(--wh-text-secondary)' }}
                  >
                    <ArrowUp size={14} strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(idx, 1)}
                    disabled={idx === items.length - 1}
                    aria-label={`Bajar elemento ${idx + 1}`}
                    className="p-1 disabled:opacity-40"
                    style={{ color: 'var(--wh-text-secondary)' }}
                  >
                    <ArrowDown size={14} strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onFieldChange(items.filter((_, i) => i !== idx))}
                    aria-label={`Eliminar elemento ${idx + 1}`}
                    className="p-1"
                    style={{ color: 'var(--wh-text-muted)' }}
                  >
                    <Trash2 size={14} strokeWidth={1.5} />
                  </button>
                </div>
              </div>

              {subFields.map((sf) => (
                <FieldControl
                  key={sf.key}
                  field={sf}
                  val={item?.[sf.key]}
                  onFieldChange={(nextSubVal) =>
                    updateItem(idx, { ...(item ?? {}), [sf.key]: nextSubVal })
                  }
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (field.type === 'boolean') {
    return (
      <label
        htmlFor={inputId}
        className="flex cursor-pointer items-center justify-between gap-3 py-1 text-sm"
        style={{ color: 'var(--wh-text-primary)' }}
      >
        <span>{field.label}</span>
        <input
          id={inputId}
          type="checkbox"
          checked={Boolean(val)}
          onChange={(e) => onFieldChange(e.target.checked)}
        />
      </label>
    );
  }

  return (
    <div>
      <label
        htmlFor={inputId}
        className="mb-1 block text-xs"
        style={{ color: 'var(--wh-text-secondary)' }}
      >
        {field.label}
      </label>

      {field.type === 'textarea' || field.type === 'markdown' ? (
        <>
          <textarea
            id={inputId}
            rows={field.type === 'markdown' ? 6 : 3}
            value={String(val ?? '')}
            placeholder={field.placeholder}
            onChange={(e) => onFieldChange(e.target.value)}
            className="w-full px-3 py-2 text-sm"
            style={{
              ...inputStyle,
              ...(field.type === 'markdown' ? { fontFamily: 'var(--wh-font-mono)' } : {}),
            }}
          />
          {field.type === 'markdown' ? (
            <p className="mt-1 text-[11px]" style={{ color: 'var(--wh-text-muted)' }}>
              Soporta ## título, **negrita**, `código`, - listas y [enlace](url).
            </p>
          ) : null}
        </>
      ) : field.type === 'select' ? (
        <select
          id={inputId}
          value={String(val ?? '')}
          onChange={(e) => onFieldChange(e.target.value)}
          className="wh-target w-full px-3 text-sm"
          style={inputStyle}
        >
          {(field.options ?? []).map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : field.type === 'color' ? (
        <div className="flex items-center gap-2">
          <input
            aria-label={`${field.label} selector`}
            type="color"
            value={/^#[0-9a-fA-F]{6}$/.test(String(val ?? '')) ? String(val) : '#171614'}
            onChange={(e) => onFieldChange(e.target.value)}
            className="h-10 w-12 cursor-pointer rounded border-0 bg-transparent p-0"
          />
          <input
            id={inputId}
            type="text"
            value={String(val ?? '')}
            onChange={(e) => onFieldChange(e.target.value)}
            className="wh-target flex-1 px-3 text-sm"
            style={{ ...inputStyle, fontFamily: 'var(--wh-font-mono)' }}
          />
        </div>
      ) : field.type === 'image' ? (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <input
              id={inputId}
              type="text"
              value={String(val ?? '')}
              placeholder={field.placeholder || '/uploads/imagen.webp'}
              onChange={(e) => onFieldChange(e.target.value)}
              className="wh-target min-w-0 flex-1 px-3 text-sm"
              style={inputStyle}
            />
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="wh-target inline-flex shrink-0 items-center gap-1.5 px-3 text-xs font-medium"
              style={{
                backgroundColor: 'var(--wh-surface)',
                border: '1px solid var(--wh-border)',
                borderRadius: 'var(--wh-radius-control)',
                color: 'var(--wh-text-primary)',
              }}
            >
              <ImageIcon size={14} strokeWidth={1.5} />
              <span>Elegir medio</span>
            </button>
          </div>

          <MediaPickerModal
            open={pickerOpen}
            onClose={() => setPickerOpen(false)}
            onSelect={(item) => onFieldChange(item.url)}
          />
        </div>
      ) : (
        <input
          id={inputId}
          type={field.type === 'url' ? 'url' : 'text'}
          value={String(val ?? '')}
          placeholder={field.placeholder}
          onChange={(e) => onFieldChange(e.target.value)}
          className="wh-target w-full px-3 text-sm"
          style={inputStyle}
        />
      )}

      {field.description ? (
        <p className="mt-1 text-[11px]" style={{ color: 'var(--wh-text-muted)' }}>
          {field.description}
        </p>
      ) : null}
    </div>
  );
}

export function SchemaInspector({ moduleDef, value, onChange }: SchemaInspectorProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const resolved = resolveBlockProps(moduleDef, value);
  const primaryFields = moduleDef.schema.fields.filter((f) => !f.advanced);
  const advancedFields = moduleDef.schema.fields.filter((f) => f.advanced);

  function setField(key: string, nextVal: unknown) {
    onChange({ ...resolved, [key]: nextVal });
  }

  return (
    <div className="space-y-4">
      <div>
        <div className="text-sm font-medium" style={{ color: 'var(--wh-text-primary)' }}>
          {moduleDef.meta.label}
        </div>
        <p className="mt-0.5 text-xs" style={{ color: 'var(--wh-text-muted)' }}>
          {moduleDef.meta.description}
        </p>
      </div>

      <div className="space-y-3.5">
        {primaryFields.map((field) => (
          <FieldControl
            key={field.key}
            field={field}
            val={resolved[field.key]}
            onFieldChange={(nextVal) => setField(field.key, nextVal)}
          />
        ))}
      </div>

      {advancedFields.length > 0 ? (
        <div
          className="pt-3"
          style={{ borderTop: '1px solid var(--wh-border)' }}
        >
          <button
            type="button"
            aria-expanded={showAdvanced}
            onClick={() => setShowAdvanced((v) => !v)}
            className="flex w-full items-center justify-between py-1.5 text-xs font-medium"
            style={{ color: 'var(--wh-text-secondary)' }}
          >
            <span>Avanzado · {advancedFields.length} más</span>
            {showAdvanced ? (
              <ChevronDown size={14} strokeWidth={1.5} />
            ) : (
              <ChevronRight size={14} strokeWidth={1.5} />
            )}
          </button>

          {showAdvanced ? (
            <div className="mt-3 space-y-3.5">
              {advancedFields.map((field) => (
                <FieldControl
                  key={field.key}
                  field={field}
                  val={resolved[field.key]}
                  onFieldChange={(nextVal) => setField(field.key, nextVal)}
                />
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
