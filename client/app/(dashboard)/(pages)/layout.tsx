import {
  Shell,
  ShellContent,
  ShellSidebar,
} from '@/components/shell'

const PagesLayout = async ({ children }: { children: React.ReactNode }) => {
  return (
    <Shell>
      <ShellSidebar />
      <ShellContent>{children}</ShellContent>
    </Shell>
  )
}

export default PagesLayout
