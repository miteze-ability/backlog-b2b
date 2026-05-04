import { NextResponse } from 'next/server';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

export async function GET() {
  try {
    const dataDir = join(process.cwd(), 'data');
    const csvPath = join(dataDir, 'backlog.csv');

    if (!existsSync(csvPath)) {
      return NextResponse.json(
        { error: 'Arquivo CSV não encontrado. Execute o script de atualização.' },
        { status: 404 }
      );
    }

    const csvContent = readFileSync(csvPath, 'utf-8');

    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('Erro ao ler CSV:', error);
    return NextResponse.json({ error: 'Erro interno ao ler o arquivo' }, { status: 500 });
  }
}
