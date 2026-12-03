import { ImageResponse } from "next/og";
import { alt, contentType, SocialCard, size } from "./_components/social-card";

export { alt, contentType, size };

export default function OpenGraphImage() {
	return new ImageResponse(<SocialCard />, size);
}
