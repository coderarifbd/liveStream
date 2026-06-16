import { prisma } from '@/lib/db';
import { checkAdminAuth } from '@/lib/auth';

export async function PUT(request, { params }) {
  try {
    const isAuthenticated = await checkAdminAuth();
    if (!isAuthenticated) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const { id } = await params;
    const categoryId = parseInt(id, 10);
    if (isNaN(categoryId)) {
      return new Response(JSON.stringify({ error: 'Invalid ID' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const { name, priority } = await request.json();
    if (!name || name.trim() === '') {
      return new Response(JSON.stringify({ error: 'Category name is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const slug = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    const parsedPriority = priority !== undefined ? (parseInt(priority, 10) || 0) : undefined;

    const updateData = { name: name.trim(), slug };
    if (parsedPriority !== undefined) {
      updateData.priority = parsedPriority;
    }

    const updatedCategory = await prisma.category.update({
      where: { id: categoryId },
      data: updateData
    });

    return new Response(JSON.stringify(updatedCategory), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return new Response(JSON.stringify({ error: 'Category name already exists' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    if (error.code === 'P2025') {
      return new Response(JSON.stringify({ error: 'Category not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    return new Response(JSON.stringify({ error: 'Failed to update category', details: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

export async function DELETE(request, { params }) {
  try {
    const isAuthenticated = await checkAdminAuth();
    if (!isAuthenticated) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const { id } = await params;
    const categoryId = parseInt(id, 10);
    if (isNaN(categoryId)) {
      return new Response(JSON.stringify({ error: 'Invalid ID' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    await prisma.category.delete({
      where: { id: categoryId }
    });

    return new Response(JSON.stringify({ message: 'Category deleted successfully' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    if (error.code === 'P2025') {
      return new Response(JSON.stringify({ error: 'Category not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    return new Response(JSON.stringify({ error: 'Failed to delete category', details: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
