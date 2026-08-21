import { getServerSession, type NextAuthOptions } from "next-auth";
import GitHubProvider from "next-auth/providers/github";
import { isAllowedGitHubId } from "@/lib/auth/authorization";

function profileGitHubId(profile: unknown) {
  if (!profile || typeof profile !== "object" || !("id" in profile)) return null;

  const id = profile.id;
  return typeof id === "number" || typeof id === "string" ? String(id) : null;
}

export const authOptions: NextAuthOptions = {
  providers: [
    GitHubProvider({
      clientId: process.env.GITHUB_ID ?? "",
      clientSecret: process.env.GITHUB_SECRET ?? "",
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60,
  },
  callbacks: {
    async signIn({ account, profile }) {
      return account?.provider === "github" && isAllowedGitHubId(profileGitHubId(profile));
    },
    async jwt({ token, account, profile }) {
      if (account?.provider === "github") {
        token.githubId = profileGitHubId(profile);
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) session.user.githubId = token.githubId ?? null;
      return session;
    },
  },
};

export async function getAuthorizedSession() {
  const session = await getServerSession(authOptions);
  return isAllowedGitHubId(session?.user?.githubId) ? session : null;
}
