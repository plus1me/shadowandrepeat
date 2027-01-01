
@file:Suppress(
  "KotlinRedundantDiagnosticSuppress",
  "PropertyName",
  "MayBeConstant",
  "RedundantVisibilityModifier",
  "RedundantCompanionReference",
  "RemoveEmptyClassBody",
  "SpellCheckingInspection",
  "unused",
)

package com.google.firebase.dataconnect.generated


import kotlinx.coroutines.flow.filterNotNull as _flow_filterNotNull
import kotlinx.coroutines.flow.map as _flow_map


public interface ListAllDataQuery :
    com.google.firebase.dataconnect.generated.GeneratedQuery<
      ExampleConnector,
      ListAllDataQuery.Data,
      Unit
    >
{
  

  
    @kotlinx.serialization.Serializable
  public data class Data(
  
    val users: List<UsersItem>,
  
    val wordLists: List<WordListsItem>,
  
    val words: List<WordsItem>,
  
    val userProgresses: List<UserProgressesItem>,
  
    val listItems: List<ListItemsItem>,
  
  ) {
    
      
        @kotlinx.serialization.Serializable
  public data class UsersItem(
  
    val email: String,
  
  ) {
    
    
  }
      
        @kotlinx.serialization.Serializable
  public data class WordListsItem(
  
    val title: String,
  
  ) {
    
    
  }
      
        @kotlinx.serialization.Serializable
  public data class WordsItem(
  
    val germanText: String,
  
    val englishText: String,
  
  ) {
    
    
  }
      
        @kotlinx.serialization.Serializable
  public data class UserProgressesItem(
  
    val masteryScore: Int,
  
  ) {
    
    
  }
      
        @kotlinx.serialization.Serializable
  public data class ListItemsItem(
  
    val id: @kotlinx.serialization.Serializable(with = com.google.firebase.dataconnect.serializers.UUIDSerializer::class) java.util.UUID,
  
  ) {
    
    
  }
      
    
    
  }
  

  public companion object {
    public val operationName: String = "ListAllData"

    public val dataDeserializer: kotlinx.serialization.DeserializationStrategy<Data> =
      kotlinx.serialization.serializer()

    public val variablesSerializer: kotlinx.serialization.SerializationStrategy<Unit> =
      kotlinx.serialization.serializer()
  }
}

public fun ListAllDataQuery.ref(
  
): com.google.firebase.dataconnect.QueryRef<
    ListAllDataQuery.Data,
    Unit
  > =
  ref(
    
      Unit
    
  )

public suspend fun ListAllDataQuery.execute(

  
    fetchPolicy: com.google.firebase.dataconnect.QueryRef.FetchPolicy = com.google.firebase.dataconnect.QueryRef.FetchPolicy.PREFER_CACHE,
  

  ): com.google.firebase.dataconnect.QueryResult<
    ListAllDataQuery.Data,
    Unit
  > =
  ref(
    
  ).execute(fetchPolicy = fetchPolicy)


  public fun ListAllDataQuery.flow(
    
    ): kotlinx.coroutines.flow.Flow<ListAllDataQuery.Data> =
    ref(
        
      ).subscribe()
      .flow
      ._flow_map { querySubscriptionResult -> querySubscriptionResult.result.getOrNull() }
      ._flow_filterNotNull()
      ._flow_map { it.data }

