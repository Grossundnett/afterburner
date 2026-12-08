import { AppNav } from "@/components/app-nav";
import { createClient, getClaims } from "@/lib/supabase/server";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: claims } = await getClaims();
  const email = claims?.claims.email as string | undefined;
  const userId = claims?.claims.sub as string | undefined;

  let updatesBadge = 0;

  if (userId) {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("get_updates", {
      p_unseen_only: true,
      p_include_p3: false,
    });
    if (!error && data) {
      updatesBadge = data.length;
    }
  }

  return (
    <>
      <AppNav email={email} updatesBadge={updatesBadge} />
      {/* On desktop, push the content right of the fixed 160px sidebar.
          On mobile, keep space below for the fixed 60px bottom bar.
          flex-1 + flex-col preserves the existing chain so pages that
          use flex-1 on their <main> still fill the viewport. */}
      <div className="relative z-[1] flex flex-1 flex-col md:ml-[168px] pb-[76px] md:pb-0">
        {children}
      </div>
    </>
  );
}
