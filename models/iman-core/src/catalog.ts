//
// Copyright © 2026 IMAN Engineering.
//
// Licensed under the Eclipse Public License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License. You may
// obtain a copy of the License at https://www.eclipse.org/legal/epl-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
//
// See the License for the specific language governing permissions and
// limitations under the License.
//

import { type Ref } from '@hcengineering/core'
import { type Builder } from '@hcengineering/model'
import core from '@hcengineering/model-core'
import imanCore, { imanCoreId, type CatalogItem } from '@hcengineering/iman-core'

interface DeviceSeed {
  slug: string
  name: string
  category: string
}

// Phase 2 device catalog. Seeded as DOMAIN_MODEL config; a runtime-managed
// catalog (add/edit in UI) is a later-phase concern.
const DEVICE_MODELS: DeviceSeed[] = [
  { slug: 'macbook-air-13-m3', name: 'MacBook Air 13" M3', category: 'Laptop' },
  { slug: 'macbook-pro-14-m3-pro', name: 'MacBook Pro 14" M3 Pro', category: 'Laptop' },
  { slug: 'dell-xps-15', name: 'Dell XPS 15', category: 'Laptop' },
  { slug: 'iphone-15', name: 'iPhone 15', category: 'Phone' },
  { slug: 'ipad-air-11', name: 'iPad Air 11"', category: 'Tablet' }
]

export function defineCatalog (builder: Builder): void {
  for (const device of DEVICE_MODELS) {
    builder.createDoc(
      imanCore.class.CatalogItem,
      core.space.Model,
      {
        kind: 'DEVICE_MODEL',
        name: device.name,
        attrs: { category: device.category },
        active: true
      },
      `${imanCoreId}:catalog:${device.slug}` as Ref<CatalogItem>
    )
  }
}
