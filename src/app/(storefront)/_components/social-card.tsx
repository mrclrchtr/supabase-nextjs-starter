export const alt = "ACOUSTIQUE — A storefront that ships, scales, and sells.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function SocialCard() {
	return (
		<div
			style={{
				backgroundColor: "#F5F2EA",
				color: "#14211F",
				display: "flex",
				fontFamily: "Arial, sans-serif",
				height: "100%",
				overflow: "hidden",
				padding: "66px 76px",
				position: "relative",
				width: "100%",
			}}
		>
			<div
				style={{
					display: "flex",
					flexDirection: "column",
					justifyContent: "space-between",
					width: "64%",
				}}
			>
				<div style={{ alignItems: "center", display: "flex", gap: 16 }}>
					<svg
						aria-hidden="true"
						width="48"
						height="48"
						viewBox="0 0 40 40"
						fill="none"
					>
						<path d="M4 34 17 6h5l14 28h-8l-9-19-9 19H4Z" fill="#1E5A4D" />
						<path d="M13 25h16l-3 5H11l2-5Z" fill="#D8E66A" />
					</svg>
					<span
						style={{
							fontSize: 24,
							fontWeight: 800,
							letterSpacing: "0.14em",
						}}
					>
						ACOUSTIQUE
					</span>
				</div>
				<div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
					<span
						style={{
							color: "#1E5A4D",
							fontSize: 16,
							fontWeight: 700,
							letterSpacing: "0.14em",
						}}
					>
						THOUGHTFUL DISCOVERY
					</span>
					<strong
						style={{
							fontFamily: "Georgia, serif",
							fontSize: 68,
							fontWeight: 500,
							letterSpacing: "-0.04em",
							lineHeight: 1.03,
							maxWidth: 690,
						}}
					>
						Good choices start with clarity.
					</strong>
					<span style={{ color: "#606B66", fontSize: 21 }}>
						A storefront that ships, scales, and sells.
					</span>
				</div>
				<span
					style={{
						color: "#606B66",
						fontSize: 13,
						fontWeight: 700,
						letterSpacing: "0.14em",
					}}
				>
					BUILT WITH INTENTION
				</span>
			</div>
			<div
				style={{
					alignItems: "center",
					backgroundColor: "#E8EADF",
					borderRadius: "50%",
					display: "flex",
					height: 510,
					justifyContent: "center",
					position: "absolute",
					right: -30,
					top: 60,
					width: 510,
				}}
			>
				<svg
					aria-hidden="true"
					width="300"
					height="300"
					viewBox="0 0 280 280"
					fill="none"
				>
					<path
						d="M31 226 119 42h35l95 184h-52l-60-127-57 127H31Z"
						fill="#1E5A4D"
					/>
					<path d="M92 174h105l-15 30H77l15-30Z" fill="#D8E66A" />
					<circle cx="238" cy="61" r="13" fill="#D8E66A" />
					<circle cx="238" cy="61" r="24" stroke="#1E5A4D" strokeOpacity=".2" />
				</svg>
			</div>
		</div>
	);
}
