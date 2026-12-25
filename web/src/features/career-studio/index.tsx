/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import {
  BriefcaseBusiness,
  CircleUserRound,
  ClipboardList,
  FileText,
  ListChecks,
  MessageCircle,
  Mic,
  Phone,
  Wrench,
} from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAuthStore } from '@/stores/auth-store'

import { BoardPanel } from './components/board-panel'
import { ChatPanel } from './components/chat-panel'
import { InterviewPanel } from './components/interview-panel'
import { JdPanel } from './components/jd-panel'
import { CareerModelField } from './components/model-field'
import { ProfilePanel } from './components/profile-panel'
import { ReviewPanel } from './components/review-panel'
import { TodayPanel } from './components/today-panel'
import { ToolsPanel } from './components/tools-panel'
import { CareerVoiceField } from './components/voice-field'
import { useCareerModel } from './hooks/use-career'
import { useCareerTts } from './hooks/use-career-tts'

import './studio.css'

const TABS = [
  { value: 'today', label: 'Today', icon: ListChecks },
  { value: 'board', label: 'Applications', icon: BriefcaseBusiness },
  { value: 'jd', label: 'Resume match', icon: FileText },
  { value: 'interview', label: 'Mock interview', icon: Mic },
  { value: 'review', label: 'Debrief', icon: ClipboardList },
  { value: 'chat', label: 'Ask the coach', icon: MessageCircle },
  { value: 'tools', label: 'Free tools', icon: Wrench },
  { value: 'profile', label: 'Profile', icon: CircleUserRound },
] as const
type CareerTab = (typeof TABS)[number]['value']

const tabPanelClassName =
  'career-tool-panel @container/career-panel min-w-0 rounded-lg focus-visible:ring-2 focus-visible:ring-ring'

export function CareerStudio() {
  const user = useAuthStore((state) => state.auth.user)
  // Remount per account so no state from another user survives a switch.
  return <CareerWorkspaceView key={`${user?.id}:${user?.group}`} />
}

function CareerWorkspaceView() {
  const { t } = useTranslation()
  const modelState = useCareerModel()
  const ttsState = useCareerTts(modelState)
  const [tab, setTab] = useState<CareerTab>('today')
  const [jd, setJd] = useState('')
  const [reviewCompany, setReviewCompany] = useState('')

  return (
    <div className='@container/career mx-auto grid w-full max-w-7xl gap-4 px-3 pt-3 pb-6 sm:gap-5 sm:px-5 sm:pt-4 xl:px-6'>
      <header className='career-heading'>
        <h1
          id='career-studio-title'
          className='text-xl leading-tight font-semibold tracking-tight sm:text-2xl'
        >
          {t('Career Studio')}
        </h1>
        <div className='text-muted-foreground flex w-fit max-w-full items-center gap-2 text-xs leading-relaxed'>
          <Phone className='size-3.5 shrink-0' aria-hidden='true' />
          <span>{t('Need to talk? Call 12356')}</span>
        </div>
      </header>

      <Tabs
        value={tab}
        className='career-workbench min-w-0 wrap-anywhere'
        onValueChange={(value) => {
          // Reading aloud belongs to the visible tab.
          ttsState.stop()
          setTab(value as CareerTab)
        }}
      >
        <TabsList
          aria-labelledby='career-studio-title'
          className='career-tool-list'
        >
          {TABS.map((item) => (
            <TabsTrigger
              key={item.value}
              value={item.value}
              className='min-h-11 min-w-0 px-1.5 text-[0.8125rem] text-balance whitespace-normal'
            >
              <item.icon aria-hidden='true' />
              <span>{t(item.label)}</span>
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value='today' className={tabPanelClassName}>
          <TodayPanel modelState={modelState} />
        </TabsContent>
        <TabsContent value='board' className={tabPanelClassName}>
          <BoardPanel
            onAnalyse={(value) => {
              setJd(value)
              setTab('jd')
            }}
            onDebrief={(application) => {
              setReviewCompany(`${application.company} ${application.role}`)
              setTab('review')
            }}
          />
        </TabsContent>
        <TabsContent value='jd' className={tabPanelClassName}>
          <JdPanel modelState={modelState} jd={jd} onJdChange={setJd} />
        </TabsContent>
        <TabsContent value='interview' className={tabPanelClassName}>
          <InterviewPanel modelState={modelState} ttsState={ttsState} />
        </TabsContent>
        <TabsContent value='review' className={tabPanelClassName}>
          <ReviewPanel
            modelState={modelState}
            ttsState={ttsState}
            company={reviewCompany}
            onCompanyChange={setReviewCompany}
          />
        </TabsContent>
        <TabsContent value='chat' className={tabPanelClassName}>
          <ChatPanel modelState={modelState} ttsState={ttsState} />
        </TabsContent>
        <TabsContent value='tools' className={tabPanelClassName}>
          <ToolsPanel modelState={modelState} />
        </TabsContent>
        <TabsContent value='profile' className={tabPanelClassName}>
          <ProfilePanel />
        </TabsContent>
        <Card
          role='complementary'
          aria-labelledby='career-model-label career-voice-title'
          className='career-settings min-w-0 gap-4 self-start overflow-visible'
        >
          <CardContent className='min-w-0'>
            <CareerModelField state={modelState} />
          </CardContent>
          <CardContent className='border-border @container/voice min-w-0 border-t pt-4'>
            <CareerVoiceField tts={ttsState} />
          </CardContent>
        </Card>
      </Tabs>
    </div>
  )
}
