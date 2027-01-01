package app.kiiro.screens.common

import app.kiiro.data.model.Category
import app.kiiro.design.Option
import app.kiiro.domain.Region

const val FALLBACK_CATEGORY = "general"

val regionNames = mapOf(Region.Domestic to "國內", Region.Overseas to "海外")

data class CategoryGroup(val category: Category, val subcategories: List<Category>)

fun groupCategories(categories: List<Category>): List<CategoryGroup> {
    val ids = categories.mapTo(mutableSetOf()) { it.id }
    val children = categories.groupBy { it.parentId }
    return categories.filter { it.parentId !in ids }.map { CategoryGroup(it, children[it.id].orEmpty()) }
}

fun categoryOptions(categories: List<Category>): List<Option<String>> = groupCategories(categories).flatMap { (category, subcategories) ->
    listOf(Option(category.id, category.name)) + subcategories.map { Option(it.id, "${category.name} › ${it.name}") }
}
