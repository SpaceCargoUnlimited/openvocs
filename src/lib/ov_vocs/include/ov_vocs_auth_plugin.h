/***
        ------------------------------------------------------------------------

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

        ------------------------------------------------------------------------
*//**
        @file           ov_vocs_auth_plugin.h

        @brief          Hook for an authentication plugin of ov_vocs.

        A plugin (a shared object in the plugin directory, see
        ov_plugin_system.h) registers itself from its ov_plugin_load():

            bool (*reg)(const ov_vocs_auth_plugin *) = ov_hashtable_get(
                symbols, OV_VOCS_AUTH_PLUGIN_REGISTER_SYMBOL);

            reg(&my_plugin);

        For each login request, before the password is checked, ov_vocs asks
        the plugin:

            OV_VOCS_AUTH_ACCEPT     the user given back is logged in, without
                                    password check
            OV_VOCS_AUTH_REJECT     the login is refused
            OV_VOCS_AUTH_PASS       the login goes on as without plugin
                                    (session, LDAP or password check)

        Without plugin, nothing changes.

        ------------------------------------------------------------------------
*/
#ifndef OV_VOCS_AUTH_PLUGIN_H
#define OV_VOCS_AUTH_PLUGIN_H

#include <stdbool.h>
#include <stddef.h>

#include <ov_base/ov_event_loop.h>
#include <ov_base/ov_json.h>
#include <ov_core/ov_io.h>
#include <ov_vocs_db/ov_vocs_db.h>

/* change the version when the interface changes */
#define OV_VOCS_AUTH_PLUGIN_REGISTER_SYMBOL "ov_vocs_auth_plugin_register_1"

#define OV_VOCS_AUTH_USER_MAX 256

/*----------------------------------------------------------------------------*/

typedef enum {

    OV_VOCS_AUTH_PASS = 0,
    OV_VOCS_AUTH_ACCEPT = 1,
    OV_VOCS_AUTH_REJECT = 2

} ov_vocs_auth_result;

/*----------------------------------------------------------------------------*/

typedef struct {

    ov_event_loop *loop;
    ov_io *io; // e.g. ov_io_get_handshake_header
    ov_vocs_db *db;

} ov_vocs_auth_plugin_env;

/*----------------------------------------------------------------------------*/

typedef struct {

    const char *name;
    void *userdata;

    /* optional, called once ov_vocs is created */
    bool (*start)(void *userdata, const ov_vocs_auth_plugin_env *env);

    /* Called for each login request (event "login" or "authenticate") of the
     * websocket socket, input is the request. On OV_VOCS_AUTH_ACCEPT, user
     * (size OV_VOCS_AUTH_USER_MAX) MUST contain the id of an existing user. */
    ov_vocs_auth_result (*login)(void *userdata, int socket,
                                 const ov_json_value *input, char *user);

    /* optional, called when ov_vocs is freed */
    void (*stop)(void *userdata);

} ov_vocs_auth_plugin;

/*----------------------------------------------------------------------------*/

/**
 *      Register the authentication plugin, before ov_vocs_create.
 *      Only one plugin is supported, a later call replaces it.
 *
 *      @param plugin   plugin, copied (NULL to unregister)
 */
bool ov_vocs_auth_plugin_register(const ov_vocs_auth_plugin *plugin);

/*----------------------------------------------------------------------------*/

/**
 *      Make ov_vocs_auth_plugin_register available to the plugins, before
 *      ov_plugin_system_load_dir.
 */
bool ov_vocs_export_symbols_for_plugins(void);

#endif
