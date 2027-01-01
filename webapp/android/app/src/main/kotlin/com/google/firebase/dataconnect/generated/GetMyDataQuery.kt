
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


public interface GetMyDataQuery :
    com.google.firebase.dataconnect.generated.GeneratedQuery<
      ExampleConnector,
      GetMyDataQuery.Data,
      Unit
    >
{
  

  
    @kotlinx.serialization.Serializable
  public data class Data(
  
    val user: User?,
  
    val wordList: WordList?,
  
    val word: Word?,
  
    val userProgress: UserProgress?,
  
    val listItem: ListItem?,
  
  ) {
    
      
        @kotlinx.serialization.Serializable
  public data class User(
  
    val email: String,
  
    val displayName: String?,
  
  ) {
    
    
  }
      
        @kotlinx.serialization.Serializable
  public data class WordList(
  
    val title: String,
  
  ) {
    
    
  }
      
        @kotlinx.serialization.Serializable
  public data class Word(
  
    val germanText: String,
  
    val englishText: String,
  
  ) {
    
    
  }
      
        @kotlinx.serialization.Serializable
  public data class UserProgress(
  
    val masteryScore: Int,
  
  ) {
    
    
  }
      
        @kotlinx.serialization.Serializable
  public data class ListItem(
  
    val word: Word,
  
  ) {
    
      
        @kotlinx.serialization.Serializable
  public data class Word(
  
    val germanText: String,
  
  ) {
    
    
  }
      
    
    
  }
      
    
    
  }
  

  public companion object {
    public val operationName: String = "GetMyData"

    public val dataDeserializer: kotlinx.serialization.DeserializationStrategy<Data> =
      kotlinx.serialization.serializer()

    public val variablesSerializer: kotlinx.serialization.SerializationStrategy<Unit> =
      kotlinx.serialization.serializer()
  }
}

public fun GetMyDataQuery.ref(
  
): com.google.firebase.dataconnect.QueryRef<
    GetMyDataQuery.Data,
    Unit
  > =
  ref(
    
      Unit
    
  )

public suspend fun GetMyDataQuery.execute(

  
    fetchPolicy: com.google.firebase.dataconnect.QueryRef.FetchPolicy = com.google.firebase.dataconnect.QueryRef.FetchPolicy.PREFER_CACHE,
  

  ): com.google.firebase.dataconnect.QueryResult<
    GetMyDataQuery.Data,
    Unit
  > =
  ref(
    
  ).execute(fetchPolicy = fetchPolicy)


  public fun GetMyDataQuery.flow(
    
    ): kotlinx.coroutines.flow.Flow<GetMyDataQuery.Data> =
    ref(
        
      ).subscribe()
      .flow
      ._flow_map { querySubscriptionResult -> querySubscriptionResult.result.getOrNull() }
      ._flow_filterNotNull()
      ._flow_map { it.data }

