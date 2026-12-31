export function LogoMark() {
  return <img src={`${import.meta.env.BASE_URL}favicon.ico?v=2`} alt="" className="size-7 shrink-0 object-contain" />;
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="text-[15px] font-semibold text-gray-900">CAA Measurement Engine</span>
    </span>
  );
}
