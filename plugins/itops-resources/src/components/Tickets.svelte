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
  // Phase 0 success criterion: cross-plugin import of role data from iman-core.
  import { IMAN_ROLES } from '@hcengineering/iman-core'
</script>

<div class="itops-scaffold">
  <h1>ITOps — Phase 0 scaffold.</h1>
  <p>Roles loaded from iman-core:</p>
  <ul>
    {#each IMAN_ROLES as role (role.key)}
      <li>{role.displayName}</li>
    {/each}
  </ul>
</div>

<style lang="scss">
  .itops-scaffold {
    padding: 2rem;
  }
</style>
