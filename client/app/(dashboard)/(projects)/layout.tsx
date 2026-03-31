import {
  Shell,
  ShellContent,
  ShellSidebar,
} from "@/components/shell"

const ProjectsLayout = async ({ children }: { children: React.ReactNode }) => {
  return (
    <Shell>
      <ShellSidebar />
      <ShellContent>{children}</ShellContent>
    </Shell>
  )
}

export default ProjectsLayout
