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
import { expect, it } from 'vitest'

import {
  encodeChannelConnectionInfo,
  parseChannelConnectionInfo,
} from '../channel-connection-info'

const url = 'https://Gateway.example.test:9443/proxy/v1/%2F/?route=a:b'
const key = 'fixture-only:a=b|c'

it('exports exactly two labeled lines and retains the full address and key', () => {
  const text = encodeChannelConnectionInfo(key, url)
  expect(text).toBe(`Base URL: ${url}\nAPI Key: ${key}`)
  expect(parseChannelConnectionInfo(text)).toEqual({ key, url })
})

it.each([
  ['LF', '\n'],
  ['CRLF', '\r\n'],
  ['CR', '\r'],
])(
  'imports %s clipboard text with surrounding whitespace',
  (_name, newline) => {
    const text = [' ', `Base URL:  ${url}`, `API Key:\t${key} `, ' '].join(
      newline
    )
    expect(parseChannelConnectionInfo(text)).toEqual({ key, url })
  }
)

it('still imports tagged JSON without altering its values', () => {
  const legacy = { key: 'fixture-line-one\nfixture-line-two', url: '' }
  const text = JSON.stringify({ _type: 'newapi_channel_conn', ...legacy })

  expect(parseChannelConnectionInfo(text)).toEqual(legacy)
})

it.each([
  ['missing key', `Base URL: ${url}`],
  ['empty URL', `Base URL: \nAPI Key: ${key}`],
  ['empty key', `Base URL: ${url}\nAPI Key: `],
  ['duplicate field', `Base URL: ${url}\nBase URL: ${url}`],
  ['extra field', `Base URL: ${url}\nAPI Key: ${key}\nExtra: value`],
  ['same-line fields', `Base URL: ${url} API Key: ${key}`],
  [
    'invalid address',
    `Base URL: http:///gateway.example.test\nAPI Key: ${key}`,
  ],
  [
    'unsupported protocol',
    `Base URL: ftp://gateway.example.test\nAPI Key: ${key}`,
  ],
  ['control character', `Base URL: ${url}\nAPI Key: fixture\u0000only`],
  ['wrong JSON tag', JSON.stringify({ _type: 'other', key, url })],
  [
    'non-string JSON key',
    JSON.stringify({ _type: 'newapi_channel_conn', key: 7, url }),
  ],
])('rejects %s without returning a partial connection', (_name, text) => {
  expect(parseChannelConnectionInfo(text)).toBeNull()
})

it('does not create a clipboard block when a value would add a line', () => {
  expect(encodeChannelConnectionInfo(`${key}\nfixture-extra`, url)).toBeNull()
  expect(encodeChannelConnectionInfo(key, `${url}\rfixture-extra`)).toBeNull()
})
