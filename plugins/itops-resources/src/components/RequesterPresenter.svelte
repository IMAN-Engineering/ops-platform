<!--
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
-->
<script lang="ts">
  import { employeeByAccountStore, PersonPresenter } from '@hcengineering/contact-resources'
  import { type Ticket } from '@hcengineering/iman-core'

  export let value: Ticket
  export let kind: 'list' | undefined = undefined

  // requester is an AccountUuid; resolve it to the workspace Person for the avatar.
  $: person = $employeeByAccountStore.get(value.requester) ?? null
</script>

<PersonPresenter value={person} shouldShowName={kind !== 'list'} shouldShowAvatar avatarSize={'card'} />
