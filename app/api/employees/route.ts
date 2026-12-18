import { NextResponse } from 'next/server';
import { getDatabase } from '@/lib/mongodb';
import { getSession } from '@/lib/auth';

export async function GET() {
  if (!await getSession()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const db = await getDatabase();
  const employees = await db.collection('employees').find({}).sort({ id: 1 }).toArray();
  return NextResponse.json(employees);
}

export async function POST(request: Request) {
  if (!await getSession()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const employee = await request.json();
  if (!employee || typeof employee.firstName !== 'string' || typeof employee.lastName !== 'string') {
    return NextResponse.json({ error: 'Invalid employee' }, { status: 400 });
  }

  const db = await getDatabase();
  const employees = db.collection('employees');
  await employees.updateOne(
    { id: Number(employee.id) },
    { $set: { ...employee, id: Number(employee.id), updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
    { upsert: true }
  );
  const saved = await employees.findOne({ id: Number(employee.id) });
  return NextResponse.json(saved, { status: 201 });
}
