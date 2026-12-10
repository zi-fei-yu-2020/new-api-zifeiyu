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
import { useQuery } from '@tanstack/react-query'
import { Gamepad2, Swords, Timer } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { PublicLayout } from '@/components/layout/components/public-layout'
import { IconBadge } from '@/components/ui/icon-badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

import { DailyChallenge } from './daily-challenge'
import { PvpLobby } from './pvp/lobby'
import { pvpStatusQueryOptions } from './query-options'

import './game-center.css'

type GameTab = 'daily' | 'pvp'

const gameModeTabClassName =
  'data-active:text-primary data-active:hover:text-primary min-h-12 min-w-0 gap-2 px-2 text-sm whitespace-normal after:inset-x-2 sm:px-4'

export function GameCenter() {
  const { t } = useTranslation()
  const pvpStatus = useQuery(pvpStatusQueryOptions)
  const [picked, setPicked] = useState<GameTab | null>(null)
  // A live or pending duel pins the PvP tab until the player chooses another
  // one, so a reload does not leave them on a tab that is not running it.
  const duelStatus = pvpStatus.data?.match?.status
  const duelLive = duelStatus === 'playing' || duelStatus === 'invited'
  let tab: GameTab = 'daily'
  if (picked) tab = picked
  else if (duelLive) tab = 'pvp'
  return (
    <PublicLayout showMainContainer={false}>
      <main className='game-center mx-auto max-w-7xl px-3 pt-[calc(var(--app-header-height)+1rem)] pb-8 sm:px-6 sm:pt-[calc(var(--app-header-height)+1.5rem)] sm:pb-12 lg:px-8'>
        <Tabs
          value={tab}
          onValueChange={(value) => setPicked(value as GameTab)}
          className='gap-3.5 sm:gap-5'
        >
          <header className='grid min-w-0 items-center gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] sm:gap-5'>
            <div className='flex min-w-0 items-center gap-2.5'>
              <IconBadge size='title' className='bg-secondary text-primary'>
                <Gamepad2 />
              </IconBadge>
              <h1 className='text-2xl font-semibold tracking-tight wrap-anywhere sm:text-3xl'>
                {t('Game Center')}
              </h1>
            </div>
            <TabsList
              aria-label={t('Game modes')}
              variant='line'
              className='grid grid-cols-2'
            >
              <TabsTrigger value='daily' className={gameModeTabClassName}>
                <Timer aria-hidden='true' className='size-4' />
                <span className='min-w-0 [overflow-wrap:anywhere]'>
                  {t('Daily challenge')}
                </span>
              </TabsTrigger>
              <TabsTrigger value='pvp' className={gameModeTabClassName}>
                <Swords aria-hidden='true' className='size-4' />
                <span className='min-w-0 [overflow-wrap:anywhere]'>
                  {t('PvP duels')}
                </span>
              </TabsTrigger>
            </TabsList>
          </header>
          {/* Both panels stay mounted: unmounting a panel would stop the run or
              duel session and with it the inputs the server is waiting for. */}
          <TabsContent value='daily' keepMounted>
            <DailyChallenge visible={tab === 'daily'} />
          </TabsContent>
          <TabsContent value='pvp' keepMounted>
            <h2 className='mb-3 text-2xl font-semibold tracking-tight sm:mb-4 sm:text-3xl'>
              {t('PvP duels')}
            </h2>
            <PvpLobby visible={tab === 'pvp'} />
          </TabsContent>
        </Tabs>
      </main>
    </PublicLayout>
  )
}
