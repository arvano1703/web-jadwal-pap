import { NextResponse } from 'next/server';

export async function POST(request) {
    try {
        // 1. Terima data dari halaman depan (Browser)
        const dataPermintaan = await request.json();

        // 2. Ambil URL Rahasia dari brankas .env.local
        const urlRahasia = process.env.RAHASIA_URL_GOOGLE;

        if (!urlRahasia) {
            return NextResponse.json({ status: "error", message: "URL API belum disetting!" }, { status: 500 });
        }

        // 3. Server Next.js diam-diam menghubungi Google Apps Script
        const responGoogle = await fetch(urlRahasia, {
            method: 'POST',
            body: JSON.stringify(dataPermintaan),
            headers: { 'Content-Type': 'text/plain' }
        });

        // 4. Kirim hasil dari Google kembali ke Browser
        const hasil = await responGoogle.json();
        return NextResponse.json(hasil);

    } catch (error) {
        return NextResponse.json({ status: "error", message: "Gagal menghubungi server" }, { status: 500 });
    }
}