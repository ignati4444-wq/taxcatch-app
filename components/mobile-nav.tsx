"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Camera, FileText, Download, Settings } from "lucide-react"
import { cn, playHaptic } from "@/lib/utils"

const navItems = [
  { href: "/documents", icon: FileText, label: "Documents" },
  { href: "/capture", icon: Camera, label: "Capturer" },
  { href: "/export", icon: Download, label: "Exporter" },
]

export function MobileNav() {
  const pathname = usePathname()

  return (
    <nav className="mobile-nav h-16 flex items-center justify-around px-2">
      {navItems.map((item) => {
        const Icon = item.icon
        const isActive = pathname === item.href

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => playHaptic('light')}
            className={cn(
              "flex flex-col items-center justify-center gap-1 px-4 py-2 rounded-lg transition-colors haptic-light",
              isActive
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Icon className={cn("h-5 w-5", isActive && "scale-110")} />
            <span className="text-xs font-medium">{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
