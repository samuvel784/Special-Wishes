export const getPublicUrl = (path: string) => {
  if (!path) return "";

  const base =
    import.meta.env.VITE_PUBLIC_URL ??
    window.location.origin;

  return `${base.replace(/\/$/, "")}/${path.replace(/^\//, "")}`;
};
