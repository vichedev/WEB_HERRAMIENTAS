import type { Tool } from './tool.entity.js';

/** Forma JSON de una herramienta según docs/API.md. */
export function toToolResponse(tool: Tool) {
  const { category } = tool;
  return {
    id: tool.id,
    name: tool.name,
    slug: tool.slug,
    shortDescription: tool.shortDescription,
    description: tool.description,
    icon: tool.icon,
    imageUrl: tool.imageUrl,
    type: tool.type,
    componentKey: tool.componentKey,
    externalUrl: tool.externalUrl,
    badge: tool.badge,
    tags: Array.isArray(tool.tags) ? tool.tags : [],
    isFeatured: tool.isFeatured,
    isActive: tool.isActive,
    order: tool.order,
    views: tool.views,
    categoryId: tool.categoryId,
    category: category
      ? {
          id: category.id,
          name: category.name,
          slug: category.slug,
          icon: category.icon,
          color: category.color,
        }
      : null,
    createdAt: tool.createdAt,
    updatedAt: tool.updatedAt,
  };
}

export type ToolResponse = ReturnType<typeof toToolResponse>;
