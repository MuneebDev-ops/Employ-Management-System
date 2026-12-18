import { NextResponse } from 'next/server';
import { getDatabase } from '@/lib/mongodb';
import { getSession } from '@/lib/auth';

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!await getSession()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { id } = await context.params;
  const employeeId = Number(id);
  if (!Number.isFinite(employeeId)) {
    return NextResponse.json({ error: 'Invalid employee ID' }, { status: 400 });
  }
  const employee = await request.json();
  const db = await getDatabase();
  const result = await db.collection('employees').findOneAndUpdate(
    { id: employeeId },
    { $set: { ...employee, id: employeeId, updatedAt: new Date() } },
    { returnDocument: 'after' }
  );
  if (!result) {
    return NextResponse.json({ error: 'Employee not found' }, { status: 404 });
  }
  return NextResponse.json(result);
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  if (!await getSession()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { id } = await context.params;
  const employeeId = Number(id);
  if (!Number.isFinite(employeeId)) {
    return NextResponse.json({ error: 'Invalid employee ID' }, { status: 400 });
  }
  const db = await getDatabase();
  const result = await db.collection('employees').deleteOne({ id: employeeId });
  if (!result.deletedCount) {
    return NextResponse.json({ error: 'Employee not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
