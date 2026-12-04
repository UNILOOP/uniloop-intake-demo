import { NextRequest, NextResponse } from 'next/server';

// Released treatment plans serve their block and layout modules from this bucket,
// which sends no CORS headers, so a local page can't import them directly.
const RELEASE_HOST = 'uniloop-patient-data.s3.us-west-1.amazonaws.com';
const RELEASE_PATH = '/treatment-releases/';

/**
 * Relays one released block or layout module (a presigned URL from the plan) so
 * the demo can import it from its own origin. Only that bucket path is allowed.
 */
export async function GET(request: NextRequest) {
  let url: URL;
  try {
    url = new URL(request.nextUrl.searchParams.get('url') ?? '');
  } catch {
    return NextResponse.json({ message: 'Invalid module URL.' }, { status: 400 });
  }
  if (
    url.protocol !== 'https:' ||
    url.host !== RELEASE_HOST ||
    !url.pathname.startsWith(RELEASE_PATH) ||
    !url.pathname.endsWith('.mjs')
  ) {
    return NextResponse.json(
      { message: 'Unsupported module URL.' },
      { status: 404 },
    );
  }
  try {
    const response = await fetch(url, {
      cache: 'no-store',
      redirect: 'manual',
      signal: AbortSignal.timeout(60000),
    });
    if (!response.ok)
      return NextResponse.json(
        { message: `Module request failed (${response.status}).` },
        { status: 502 },
      );
    return new NextResponse(await response.arrayBuffer(), {
      headers: {
        'Content-Type': 'text/javascript; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return NextResponse.json(
      { message: 'Unable to reach the module host.' },
      { status: 502 },
    );
  }
}
