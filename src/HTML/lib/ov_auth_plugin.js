/***
    ---------------------------------------------------------------------------

    Copyright (c) 2026 Space Cargo Unlimited S.A.S.

    Licensed under the Apache License, Version 2.0 (the "License");
    you may not use this file except in compliance with the License.
    You may obtain a copy of the License at

            http://www.apache.org/licenses/LICENSE-2.0

    Unless required by applicable law or agreed to in writing, software
    distributed under the License is distributed on an "AS IS" BASIS,
    WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
    See the License for the specific language governing permissions and
    limitations under the License.

    This file is part of the openvocs project. https://openvocs.org

    ---------------------------------------------------------------------------
*//**
    @file           ov_auth_plugin.js

    @brief          Optional authentication plugin of the web interfaces,
                    the browser side of ov_vocs_auth_plugin.h.

                    Set AUTH_PLUGIN_SCRIPT in /config_vocs.js to the url of an
                    ES module whose default export may implement:

                        async auto_login()      login without the form,
                                                true when logged in
                        async on_login_failed() a session could not be resumed,
                                                true when handled
                        async logout()          after the openvocs logout,
                                                true when handled (otherwise
                                                the page is reloaded)

                    Without AUTH_PLUGIN_SCRIPT every hook returns false and
                    nothing changes.

    ---------------------------------------------------------------------------
*/

let plugin = undefined;

async function load() {
    if (plugin !== undefined)
        return plugin;
    plugin = null;
    if (typeof AUTH_PLUGIN_SCRIPT === "string" && AUTH_PLUGIN_SCRIPT) {
        try {
            const module = await import(AUTH_PLUGIN_SCRIPT);
            plugin = module.default || module;
            console.log("(auth plugin) loaded " + AUTH_PLUGIN_SCRIPT);
        } catch (error) {
            console.error("(auth plugin) failed to load " + AUTH_PLUGIN_SCRIPT, error);
        }
    }
    return plugin;
}

async function call(name) {
    const p = await load();
    if (!p || typeof p[name] !== "function")
        return false;
    try {
        return !!(await p[name]());
    } catch (error) {
        console.error("(auth plugin) " + name + " failed", error);
        return false;
    }
}

export async function auto_login() {
    return call("auto_login");
}

export async function on_login_failed() {
    return call("on_login_failed");
}

export async function logout() {
    return call("logout");
}
