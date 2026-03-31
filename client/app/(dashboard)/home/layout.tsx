import { Shell, ShellSidebar, ShellContent } from '@/components/shell'
import { ChatArea } from '@/components/chat/chat-area'

const HomeLayout = async ({ children }: { children: React.ReactNode }) => {
  return (
    <Shell>
      <ShellSidebar />
      <ShellContent>
        <ChatArea />
      </ShellContent>
    </Shell>
  )
}

export default HomeLayout
