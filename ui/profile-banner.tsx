export const ProfileBanner = ({ title, intro }: { title: string; intro: string }) => (
  <div className="mb-6 rounded-xl bg-[var(--color-primary)] px-6 py-8 text-white">
    <p className="text-2xl font-bold">{title}</p>
    <p className="mt-2 text-sm">{intro}</p>
  </div>
)
