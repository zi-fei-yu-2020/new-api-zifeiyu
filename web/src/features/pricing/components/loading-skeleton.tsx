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
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

import { VIEW_MODES, type ViewMode } from '../constants'

export interface LoadingSkeletonProps {
  viewMode?: ViewMode
}

export function LoadingSkeleton(props: LoadingSkeletonProps) {
  return (
    <div aria-busy='true'>
      <div className='border-border mb-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b pb-3 sm:mb-4 sm:pb-4'>
        <div className='flex min-w-0 flex-1 flex-col gap-1.5'>
          <Skeleton className='h-8 w-36 max-w-full sm:h-10 sm:w-56' />
          <Skeleton className='h-5 w-full max-w-xl' />
        </div>
        <Skeleton className='h-4 w-32 max-w-full' />
      </div>
      <div className='grid gap-3 sm:gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]'>
        <div className='bg-card hidden self-start rounded-xl border p-3.5 lg:block'>
          <Skeleton className='mb-4 h-5 w-24' />
          {Array.from({ length: 5 }, (_, index) => (
            <div
              key={index}
              className='flex flex-col gap-3 border-b py-4 last:border-0'
            >
              <Skeleton className='h-4 w-28' />
              <div className='flex flex-wrap gap-2'>
                <Skeleton className='h-7 w-24' />
                <Skeleton className='h-7 w-20' />
                <Skeleton className='h-7 w-28' />
              </div>
            </div>
          ))}
        </div>
        <div className='flex min-w-0 flex-col gap-3 sm:gap-4'>
          <div className='bg-card flex min-w-0 flex-col gap-2.5 rounded-xl border p-2.5 sm:gap-3 sm:p-3.5'>
            <div className='flex gap-2'>
              <Skeleton className='h-11 min-w-0 flex-1 rounded-lg' />
              <Skeleton className='h-11 w-20 shrink-0 rounded-lg lg:hidden' />
            </div>
            <div className='border-border/70 flex flex-wrap items-center justify-between gap-2 border-t pt-2.5'>
              <Skeleton className='h-7 w-20' />
              <div className='flex flex-wrap gap-2'>
                <Skeleton className='h-7 w-32' />
                <Skeleton className='h-7 w-20' />
                <Skeleton className='h-7 w-24' />
              </div>
            </div>
          </div>
          {props.viewMode === VIEW_MODES.TABLE ? (
            <div className='bg-card overflow-hidden rounded-xl border'>
              {Array.from({ length: 10 }, (_, index) => (
                <div
                  key={index}
                  className='flex gap-4 border-b p-4 last:border-0'
                >
                  <Skeleton className='h-5 w-40 max-w-full' />
                  <Skeleton className='h-5 flex-1' />
                  <Skeleton className='h-5 w-20' />
                </div>
              ))}
            </div>
          ) : (
            <div className='grid grid-cols-1 gap-2.5 sm:gap-3 md:grid-cols-2 xl:grid-cols-3'>
              {Array.from({ length: 6 }, (_, index) => (
                <Card key={index} className='gap-2.5 pt-3 sm:gap-3 sm:pt-4'>
                  <CardHeader className='flex flex-row items-start gap-2.5 px-3 sm:px-4'>
                    <Skeleton className='size-9 shrink-0 rounded-lg sm:size-10' />
                    <div className='flex min-w-0 flex-1 flex-col gap-2'>
                      <Skeleton className='h-5 w-40 max-w-full' />
                      <Skeleton className='h-3 w-20' />
                    </div>
                    <Skeleton className='size-8 shrink-0' />
                  </CardHeader>
                  <CardContent className='flex flex-1 flex-col gap-2.5 px-3 sm:gap-3 sm:px-4'>
                    <div className='border-border/75 flex flex-col gap-2 border-y py-2.5 sm:py-3'>
                      <Skeleton className='h-4 w-16' />
                      <div className='grid grid-cols-3 gap-2'>
                        <Skeleton className='h-7' />
                        <Skeleton className='h-7' />
                        <Skeleton className='h-7' />
                      </div>
                    </div>
                    <div className='flex flex-col gap-2'>
                      <Skeleton className='h-3.5 w-full' />
                      <Skeleton className='h-3.5 w-4/5' />
                    </div>
                    <div className='grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-2 gap-y-1.5'>
                      <Skeleton className='h-3 w-12 max-w-full' />
                      <Skeleton className='h-3 w-28 max-w-full' />
                      <Skeleton className='h-3 w-16 max-w-full' />
                      <Skeleton className='h-3 w-28 max-w-full' />
                    </div>
                  </CardContent>
                  <CardFooter className='bg-transparent px-3 py-2 sm:px-4'>
                    <div className='flex w-full flex-wrap items-center gap-x-3 gap-y-1'>
                      <div className='flex flex-wrap items-start gap-3'>
                        <div className='flex w-24 shrink-0 flex-col gap-1'>
                          <Skeleton className='h-4 w-10' />
                          <div className='flex h-3 items-center justify-between'>
                            {Array.from({ length: 24 }, (_, bar) => (
                              <Skeleton
                                key={bar}
                                className='h-full w-[3px] rounded-xs'
                              />
                            ))}
                          </div>
                        </div>
                        <Skeleton className='h-8 w-6' />
                        <Skeleton className='h-8 w-8' />
                      </div>
                      <Skeleton className='ml-auto h-7 w-12' />
                    </div>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
