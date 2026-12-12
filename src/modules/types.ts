import type React from 'react';

export type ModuleCategory =
  | 'layout'
  | 'content'
  | 'media'
  | 'showcase'
  | 'conversion'
  | 'experimental';

export type FieldType =
  | 'text'
  | 'textarea'
  | 'markdown'
  | 'image'
  | 'gallery'
  | 'url'
  | 'select'
  | 'boolean'
  | 'color'
  | 'list';

export interface SelectOption {
  label: string;
  value: string;
}

export interface ModuleFieldSchema {
  key: string;
  label: string;
  type: FieldType;
  description?: string;
  required?: boolean;
  placeholder?: string;
  options?: SelectOption[];
  itemFields?: ModuleFieldSchema[];
  advanced?: boolean;
}

export interface ModuleMeta {
  type: string;
  label: string;
  category: ModuleCategory;
  icon: string;
  description: string;
}

export interface ModuleSchema<TProps extends Record<string, unknown>> {
  fields: ModuleFieldSchema[];
  defaultProps: TProps;
}

export interface ModuleComponentProps<TProps extends Record<string, unknown>> {
  props: TProps;
  blockId: string;
  isPreview?: boolean;
}

export interface ModuleDefinition<
  TProps extends Record<string, unknown> = Record<string, unknown>,
> {
  meta: ModuleMeta;
  schema: ModuleSchema<TProps>;
  Component: React.ComponentType<ModuleComponentProps<TProps>>;
}
