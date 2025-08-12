// Temporary workaround for missing NextAuthOptions type
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type NextAuthOptions = any;
import CredentialsProvider from "next-auth/providers/credentials"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { prisma } from "./prisma"
import bcrypt from "bcryptjs"

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        const user = await prisma.user.findUnique({
          where: {
            email: credentials.email
          }
        })

        if (!user || !user.password) {
          return null
        }

        const isPasswordValid = await bcrypt.compare(
          credentials.password,
          user.password
        )

        if (!isPasswordValid) {
          return null
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
        }
      }
    })
  ],
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/auth/signin",
  },
  callbacks: {
  async jwt({ token, user, trigger, session }: { token: unknown; user?: unknown; trigger?: unknown; session?: unknown }) {
    const t = token as { id?: string; image?: string; name?: string }
    const s = session as { name?: string; image?: string }
    if (user) {
      t.id = (user as { id?: string }).id
      t.image = (user as { image?: string }).image
    }
    // Update token when session is updated
    if (trigger === "update" && session) {
      if (s.name) t.name = s.name
      if (s.image !== undefined) t.image = s.image
    }
    return t
  },
  async session({ session, token }: { session: unknown; token: unknown }) {
    const s = session as { user: { id?: string; name?: string; email?: string; image?: string } }
    const t = token as { id?: string }
    if (token) {
      s.user.id = t.id as string
      // Always fetch fresh user data to get latest image
      const user = await prisma.user.findUnique({
        where: { id: t.id as string },
        select: { name: true, email: true, image: true }
      })
      if (user) {
        s.user.name = user.name ?? undefined;
        s.user.email = user.email;
        s.user.image = user.image ?? undefined;
      }
    }
    return s
  },
  },
}
