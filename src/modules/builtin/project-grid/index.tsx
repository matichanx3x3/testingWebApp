import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { ModuleDefinition } from '@/modules/types';
import { sanitizeHref, withBasePath } from '@/modules/utils/safe-url';

export interface ProjectCardItem {
  title: string;
  summary: string;
  coverUrl?: string;
  tags?: string;
  year?: string;
  href: string;
}

export interface ProjectGridProps extends Record<string, unknown> {
  title: string;
  subtitle: string;
  columns: '2' | '3';
  projects: ProjectCardItem[];
}

function ProjectGridComponent({ props }: { props: ProjectGridProps }) {
  const projects = Array.isArray(props.projects) ? props.projects : [];
  const gridColsClass =
    props.columns === '3'
      ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
      : 'grid-cols-1 md:grid-cols-2';

  return (
    <section className="py-12">
      <div className="wh-container">
        {props.title ? (
          <div className="mb-8 max-w-2xl">
            <h2
              className="text-2xl tracking-tight sm:text-3xl"
              style={{
                fontFamily: 'var(--wh-font-display)',
                color: 'var(--wh-text-primary)',
              }}
            >
              {props.title}
            </h2>
            {props.subtitle ? (
              <p className="mt-2 text-base" style={{ color: 'var(--wh-text-secondary)' }}>
                {props.subtitle}
              </p>
            ) : null}
          </div>
        ) : null}

        {projects.length === 0 ? (
          <div
            className="p-8 text-sm"
            style={{
              backgroundColor: 'var(--wh-surface)',
              border: '1px solid var(--wh-border)',
              borderRadius: 'var(--wh-radius-card)',
              color: 'var(--wh-text-muted)',
            }}
          >
            Añade proyectos desde el inspector para mostrarlos aquí.
          </div>
        ) : (
          <div className={`grid gap-6 ${gridColsClass}`}>
            {projects.map((project, idx) => (
              <a
                key={`${project.title}-${idx}`}
                href={sanitizeHref(project.href, '#')}
                style={{
                  backgroundColor: 'var(--wh-surface-raised)',
                  border: '1px solid var(--wh-border)',
                  borderRadius: 'var(--wh-radius-card)',
                }}
                className="group flex flex-col overflow-hidden transition-opacity hover:opacity-90"
              >
                {project.coverUrl ? (
                  <div
                    className="aspect-[16/10] w-full overflow-hidden"
                    style={{ backgroundColor: 'var(--wh-surface)' }}
                  >
                    <img
                      src={withBasePath(project.coverUrl)}
                      alt={project.title}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : null}

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h3
                        className="text-lg font-medium leading-snug"
                        style={{ color: 'var(--wh-text-primary)' }}
                      >
                        {project.title}
                      </h3>
                      <ArrowUpRight
                        size={18}
                        strokeWidth={1.5}
                        aria-hidden="true"
                        className="mt-0.5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        style={{ color: 'var(--wh-text-muted)' }}
                      />
                    </div>

                    {project.summary ? (
                      <p
                        className="mt-2 text-sm leading-relaxed"
                        style={{ color: 'var(--wh-text-secondary)' }}
                      >
                        {project.summary}
                      </p>
                    ) : null}
                  </div>

                  {project.tags || project.year ? (
                    <div
                      className="mt-4 flex items-center justify-between gap-3 pt-3 text-xs"
                      style={{
                        borderTop: '1px solid var(--wh-border)',
                        color: 'var(--wh-text-muted)',
                      }}
                    >
                      <span>{project.tags || ''}</span>
                      {project.year ? (
                        <span
                          className="wh-tabular shrink-0"
                          style={{ fontFamily: 'var(--wh-font-mono)' }}
                        >
                          {project.year}
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </a>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export const projectGridModule: ModuleDefinition<ProjectGridProps> = {
  meta: {
    type: 'project-grid',
    label: 'Cuadrícula de proyectos',
    category: 'showcase',
    icon: 'FolderKanban',
    description: 'Tarjetas de proyectos con portada, resumen, año y enlace a su case study.',
  },
  schema: {
    fields: [
      { key: 'title', label: 'Título de sección', type: 'text' },
      { key: 'subtitle', label: 'Subtítulo', type: 'textarea' },
      {
        key: 'columns',
        label: 'Columnas en escritorio',
        type: 'select',
        options: [
          { label: '2 columnas', value: '2' },
          { label: '3 columnas', value: '3' },
        ],
      },
      {
        key: 'projects',
        label: 'Proyectos',
        type: 'list',
        itemFields: [
          { key: 'title', label: 'Nombre', type: 'text', required: true },
          { key: 'summary', label: 'Resumen', type: 'textarea' },
          { key: 'coverUrl', label: 'Portada', type: 'image' },
          { key: 'tags', label: 'Etiquetas', type: 'text' },
          { key: 'year', label: 'Año', type: 'text' },
          { key: 'href', label: 'Enlace al case study', type: 'url', required: true },
        ],
      },
    ],
    defaultProps: {
      title: 'Trabajo seleccionado',
      subtitle: 'Casos de estudio publicados recientemente.',
      columns: '2',
      projects: [
        {
          title: 'Sistema editorial para archivo visual',
          summary: 'Diseño de retícula, catálogo filtrable y optimización de lectura.',
          coverUrl: '',
          tags: 'Diseño web, Arquitectura',
          year: '2026',
          href: '/proyectos',
        },
      ],
    },
  },
  Component: ProjectGridComponent,
};
