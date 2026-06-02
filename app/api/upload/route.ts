import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getR2, getR2Bucket } from "@/lib/r2";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body: unknown = await req.json();
  if (
    !body ||
    typeof body !== "object" ||
    !("filename" in body) ||
    !("contentType" in body) ||
    typeof body.filename !== "string" ||
    typeof body.contentType !== "string" ||
    !body.contentType.startsWith("image/")
  ) {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }

  const { filename, contentType } = body;
  const key = `screenshots/${Date.now()}-${filename}`;

  const command = new PutObjectCommand({
    Bucket: getR2Bucket(),
    Key: key,
    ContentType: contentType,
  });

  const url = await getSignedUrl(getR2(), command, { expiresIn: 300 });

  return NextResponse.json({ url, key });
}
