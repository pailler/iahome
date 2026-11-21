import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';
import {
  PARTICULIERS_AIDE_CHANNELS,
  PARTICULIERS_BLOCKAGE_TYPES,
  PARTICULIERS_DEVICES,
  PARTICULIERS_URGENCY_LEVELS,
} from '@/utils/particuliersMarketing';

function labelForId<T extends { id: string; label: string }>(list: readonly T[], id: string) {
  return list.find((x) => x.id === id)?.label ?? id;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { device, blockages, urgency, channel, name, email, phone, details } = body;

    if (!name || !email || !details || !device || !urgency || !channel || !Array.isArray(blockages) || !blockages.length) {
      return NextResponse.json({ error: 'Champs obligatoires manquants' }, { status: 400 });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: 'Adresse e-mail invalide' }, { status: 400 });
    }

    if (!process.env.RESEND_API_KEY) {
      return NextResponse.json({ error: 'Service e-mail indisponible' }, { status: 500 });
    }

    const resend = new Resend(process.env.RESEND_API_KEY);
    const blockageLabels = blockages.map((id: string) => labelForId(PARTICULIERS_BLOCKAGE_TYPES, id)).join(', ');
    const channelLabel = labelForId(PARTICULIERS_AIDE_CHANNELS, channel);
    const channelInfo = PARTICULIERS_AIDE_CHANNELS.find((c) => c.id === channel);

    const text = `
Demande aide particuliers — iahome.fr/aide-aux-debutants

Nom : ${name}
E-mail : ${email}
Téléphone : ${phone || '—'}

Appareil : ${labelForId(PARTICULIERS_DEVICES, device)}
Blocages : ${blockageLabels}
Urgence : ${labelForId(PARTICULIERS_URGENCY_LEVELS, urgency)}
Canal souhaité : ${channelLabel} (${channelInfo?.priceLabel ?? ''} indicatif)

Description :
${details}
`.trim();

    const { error } = await resend.emails.send({
      from: 'IA Home <noreply@iahome.fr>',
      to: ['formateur_tic@hotmail.com'],
      subject: '[IAHome Particuliers] Nouvelle demande d aide',
      text,
      replyTo: email,
    });

    if (error) {
      return NextResponse.json({ error: error.message || 'Erreur envoi' }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}