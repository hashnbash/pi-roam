// The icons Pi Roam's set lacks, drawn on its 20 px box.

function Icon({ path, transform }: { readonly path: string; readonly transform?: string }) {
	return (
		<svg
			aria-hidden="true"
			fill="none"
			stroke="currentColor"
			strokeLinecap="round"
			strokeLinejoin="round"
			strokeWidth="1.5"
			viewBox="0 0 20 20"
		>
			<path d={path} transform={transform} />
		</svg>
	);
}

export function SortIcon() {
	return <Icon path="M4 6h12M6.5 10h7M9 14h2" />;
}

export function AddFolderIcon() {
	return (
		<Icon path="M3 14.5v-8A1.5 1.5 0 0 1 4.5 5h3l1.5 2h6.5A1.5 1.5 0 0 1 17 8.5v6a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 14.5ZM10 9.5v4M8 11.5h4" />
	);
}

/** A power plug, its prongs up and to the left. */
export function PlugIcon() {
	return (
		<Icon
			path="M7.7 2v3.7M12.3 2v3.7M6.1 5.7h7.8a.9.9 0 0 1 .9.9v2.1c0 1.6-.7 3-2 3.9-.7.5-1 1-1 1.8v2.7a.9.9 0 0 1-.9.9H9.1a.9.9 0 0 1-.9-.9v-2.7c0-.8-.3-1.3-1-1.8-1.3-.9-2-2.3-2-3.9V6.6a.9.9 0 0 1 .9-.9Z"
			transform="rotate(-45 10 10)"
		/>
	);
}

/** A window with its sidebar marked, as macOS apps draw their sidebar's toggle. */
export function SidebarIcon() {
	return (
		<Icon path="M5 4h10a2.5 2.5 0 0 1 2.5 2.5v7A2.5 2.5 0 0 1 15 16H5a2.5 2.5 0 0 1-2.5-2.5v-7A2.5 2.5 0 0 1 5 4ZM6 7.5v5" />
	);
}
