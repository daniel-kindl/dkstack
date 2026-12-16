package com.example.simmer

import androidx.compose.runtime.Composable
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument

@Composable
fun SimmerNavHost() {
    val nav = rememberNavController()
    NavHost(navController = nav, startDestination = "home") {
        composable("home") {
            HomeScreen(
                onSearch = { nav.navigate("search") },
                onRecipe = { id -> nav.navigate("recipe/$id") },
                onShoppingList = { nav.navigate("shopping") },
            )
        }
        composable("search") {
            SearchScreen(onRecipe = { id -> nav.navigate("recipe/$id") }, onBack = { nav.popBackStack() })
        }
        composable("recipe/{id}", arguments = listOf(navArgument("id") { type = NavType.StringType })) { entry ->
            val id = entry.arguments?.getString("id").orEmpty()
            RecipeScreen(
                id = id,
                onStartCooking = { nav.navigate("cook/$id/0") },
                onAddToShoppingList = { nav.navigate("shopping") },
                onBack = { nav.popBackStack() },
            )
        }
        composable("cook/{id}/{step}") { entry ->
            val id = entry.arguments?.getString("id").orEmpty()
            val step = entry.arguments?.getString("step")?.toIntOrNull() ?: 0
            CookStepScreen(
                id = id,
                step = step,
                onNext = { nav.navigate("cook/$id/${step + 1}") },
                onDone = { nav.navigate("done/$id") },
                onExit = { nav.popBackStack("recipe/$id", inclusive = false) },
            )
        }
        composable("done/{id}") { DoneScreen(onHome = { nav.popBackStack("home", inclusive = false) }) }
        composable("shopping") { ShoppingListScreen(onBack = { nav.popBackStack() }) }
    }
}
